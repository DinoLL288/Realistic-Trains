package dev.permanentway.bridge.export;

import net.minecraft.client.Minecraft;
import net.minecraft.world.phys.Vec3;

import java.lang.reflect.Field;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/**
 * Reads the client-side Create railway graph without a compile-time dependency
 * on Create. Create is still required at runtime; this class only uses
 * reflection so the bridge can load in instances that do not have it.
 *
 * <p>Create stores nodes and connections in {@code CreateClient.RAILWAYS}. Each
 * connection is sampled with {@code TrackEdge.getPosition(graph, t)}, which is
 * the same centreline Create uses for its own track rendering. Straight edges
 * need two points; curves are sampled at roughly one block intervals.</p>
 */
public final class CreateTrackGraphExporter implements TrackExporter
{
    private static final String CREATE_CLIENT_CLASS = "com.simibubi.create.CreateClient";
    private static final String CREATE_CLASS = "com.simibubi.create.Create";
    private static final double SAMPLE_METRES = 1.0;
    private static final int MIN_CURVE_SAMPLES = 4;
    private static final int MAX_CURVE_SAMPLES = 64;
    private static final double LEAD_IN_BLOCKS = 0.5;

    @Override
    public TrackExportDocument export()
    {
        Class<?> createClass = findCreateClass();
        Object manager = readStaticField(createClass, "RAILWAYS");
        if (manager == null)
        {
            throw new IllegalStateException("Create's railway manager is not initialised.");
        }

        Minecraft minecraft = Minecraft.getInstance();
        if (minecraft.level == null)
        {
            throw new IllegalStateException("Load a world before exporting track.");
        }
        String dimension = minecraft.level.dimension().location().toString();

        Object networks = readField(manager, "trackNetworks");
        if (!isNonEmptyMap(networks))
        {
            // On an integrated server the authoritative graph can still be on
            // Create.RAILWAYS. Try it before telling the player there is no track.
            try
            {
                Object fallback = readStaticField(Class.forName(CREATE_CLASS), "RAILWAYS");
                Object fallbackNetworks = readField(fallback, "trackNetworks");
                if (isNonEmptyMap(fallbackNetworks))
                {
                    networks = fallbackNetworks;
                }
            }
            catch (ClassNotFoundException | LinkageError | IllegalStateException ignored)
            {
                // Keep the original client-side result.
            }
        }
        if (!(networks instanceof Map<?, ?> networkMap) || networkMap.isEmpty())
        {
            throw new IllegalStateException("Create has no track networks in this world yet.");
        }

        TrackExportDocument document = new TrackExportDocument();
        document.name = "Create track network — " + dimension;
        document.dimension = dimension;
        document.source = "Create client railway graph";

        Set<String> seenEdges = new HashSet<>();
        for (Object graph : networkMap.values())
        {
            Object nodes = readField(graph, "nodes");
            if (!(nodes instanceof Map<?, ?> nodeMap))
            {
                continue;
            }
            for (Object node : nodeMap.values())
            {
                Object connections = call(graph, "getConnectionsFrom", node);
                if (!(connections instanceof Map<?, ?> edgeMap))
                {
                    continue;
                }
                for (Object edge : edgeMap.values())
                {
                    if (edge != null)
                    {
                        addEdge(document, graph, edge, dimension, seenEdges);
                    }
                }
            }
        }

        if (document.paths.isEmpty())
        {
            throw new IllegalStateException("No Create track was found in " + dimension
                    + ". Build track in this dimension first.");
        }
        return document;
    }

    /** Used by {@code /pwline status} without loading any Create classes. */
    public static boolean isAvailable()
    {
        try
        {
            findCreateClass();
            return true;
        }
        catch (IllegalStateException exception)
        {
            return false;
        }
    }

    private static boolean isNonEmptyMap(Object value)
    {
        return value instanceof Map<?, ?> map && !map.isEmpty();
    }

    private static Class<?> findCreateClass()
    {
        try
        {
            return Class.forName(CREATE_CLIENT_CLASS);
        }
        catch (ClassNotFoundException | LinkageError ignored)
        {
            try
            {
                return Class.forName(CREATE_CLASS);
            }
            catch (ClassNotFoundException | LinkageError error)
            {
                throw new IllegalStateException("Create is not installed, so there is no track graph to export.");
            }
        }
    }

    private static void addEdge(TrackExportDocument document, Object graph, Object edge, String dimension,
            Set<String> seenEdges)
    {
        Object node1 = readField(edge, "node1");
        Object node2 = readField(edge, "node2");
        if (node1 == null || node2 == null
                || !dimension.equals(nodeDimension(node1)) || !dimension.equals(nodeDimension(node2)))
        {
            return;
        }
        int id1 = nodeId(node1);
        int id2 = nodeId(node2);
        String key = edgeKey(edge, graph, id1, id2);
        if (!seenEdges.add(key))
        {
            return;
        }

        boolean turn = Boolean.TRUE.equals(call(edge, "isTurn"));
        double length = ((Number) call(edge, "getLength")).doubleValue();
        int samples = turn
                ? Math.max(MIN_CURVE_SAMPLES,
                        Math.min(MAX_CURVE_SAMPLES, (int) Math.ceil(length / SAMPLE_METRES)))
                : 1;

        TrackExportDocument.Path path = new TrackExportDocument.Path();
        String graphId = String.valueOf(readField(graph, "id"));
        path.id = graphId + ":" + Math.min(id1, id2) + "-" + Math.max(id1, id2);
        path.name = "Track " + id1 + "-" + id2 + (turn ? " curve" : "") + " (" + materialId(edge) + ")";

        Vec3 first = position(edge, graph, 0.0);
        if (turn)
        {
            addLeadIn(path, edge, graph, first);
        }
        for (int index = 0; index <= samples; index += 1)
        {
            Vec3 point = index == 0 ? first : position(edge, graph, (double) index / samples);
            path.points.add(new TrackExportDocument.Point(point.x, point.y, point.z));
        }
        document.paths.add(path);
    }

    /**
     * Create stores a separate TrackEdge object for each direction. This key is
     * direction-independent so one physical connection is exported once.
     */
    private static String edgeKey(Object edge, Object graph, int id1, int id2)
    {
        String start = coordinateKey(position(edge, graph, 0.0));
        String end = coordinateKey(position(edge, graph, 1.0));
        String first = start.compareTo(end) <= 0 ? start : end;
        String second = start.compareTo(end) <= 0 ? end : start;
        double length = ((Number) call(edge, "getLength")).doubleValue();
        return Math.min(id1, id2) + "-" + Math.max(id1, id2)
                + "|" + materialId(edge)
                + "|" + Math.round(length * 10.0)
                + "|" + first + "|" + second;
    }

    private static String coordinateKey(Vec3 point)
    {
        return Math.round(point.x * 100.0) + "," + Math.round(point.y * 100.0) + "," + Math.round(point.z * 100.0);
    }

    /**
     * The line survey treats the first section of a path as straight because it
     * has no incoming heading. A short tangent lead-in gives the first real
     * curve section an incoming heading so it can be measured as a curve.
     */
    private static void addLeadIn(TrackExportDocument.Path path, Object edge, Object graph, Vec3 first)
    {
        Object rawDirection = call(edge, "getDirectionAt", 0.0);
        if (!(rawDirection instanceof Vec3 direction))
        {
            return;
        }
        Vec3 next = position(edge, graph, 1.0 / MAX_CURVE_SAMPLES);
        if (direction.lengthSqr() < 1.0E-8 || direction.dot(next.subtract(first)) < 0)
        {
            direction = direction.scale(-1);
        }
        if (direction.lengthSqr() < 1.0E-8)
        {
            return;
        }
        Vec3 lead = first.subtract(direction.normalize().scale(LEAD_IN_BLOCKS));
        path.points.add(new TrackExportDocument.Point(lead.x, lead.y, lead.z));
    }

    private static Vec3 position(Object edge, Object graph, double t)
    {
        return (Vec3) call(edge, "getPosition", graph, t);
    }

    private static String nodeDimension(Object node)
    {
        Object location = call(node, "getLocation");
        Object key = call(location, "getDimension");
        return String.valueOf(call(key, "location"));
    }

    private static int nodeId(Object node)
    {
        return ((Number) call(node, "getNetId")).intValue();
    }

    private static String materialId(Object edge)
    {
        Object material = call(edge, "getTrackMaterial");
        Object id = material == null ? null : readField(material, "id");
        return id == null ? "unknown material" : id.toString();
    }

    private static Object readStaticField(Class<?> type, String name)
    {
        Class<?> current = type;
        while (current != null)
        {
            try
            {
                Field field = current.getDeclaredField(name);
                field.setAccessible(true);
                return field.get(null);
            }
            catch (NoSuchFieldException exception)
            {
                current = current.getSuperclass();
            }
            catch (IllegalAccessException exception)
            {
                throw new IllegalStateException("Cannot read Create field " + name + ".", exception);
            }
        }
        throw new IllegalStateException("Create field " + name + " was not found.");
    }

    private static Object readField(Object target, String name)
    {
        Class<?> current = target.getClass();
        while (current != null)
        {
            try
            {
                Field field = current.getDeclaredField(name);
                field.setAccessible(true);
                return field.get(target);
            }
            catch (NoSuchFieldException exception)
            {
                current = current.getSuperclass();
            }
            catch (IllegalAccessException exception)
            {
                throw new IllegalStateException("Cannot read Create field " + name + ".", exception);
            }
        }
        throw new IllegalStateException("Create field " + name + " was not found.");
    }

    private static Object call(Object target, String name, Object... arguments)
    {
        for (Method method : target.getClass().getMethods())
        {
            if (!method.getName().equals(name) || method.getParameterCount() != arguments.length)
            {
                continue;
            }
            if (!argumentsMatch(method.getParameterTypes(), arguments))
            {
                continue;
            }
            try
            {
                method.setAccessible(true);
                return method.invoke(target, arguments);
            }
            catch (InvocationTargetException exception)
            {
                Throwable cause = exception.getCause();
                if (cause instanceof RuntimeException runtimeException)
                {
                    throw runtimeException;
                }
                if (cause instanceof Error error)
                {
                    throw error;
                }
                throw new IllegalStateException("Create method " + name + " failed.", cause);
            }
            catch (IllegalAccessException exception)
            {
                throw new IllegalStateException("Cannot call Create method " + name + ".", exception);
            }
        }
        throw new IllegalStateException("Create method " + name + " was not found.");
    }

    private static boolean argumentsMatch(Class<?>[] types, Object[] arguments)
    {
        for (int index = 0; index < types.length; index += 1)
        {
            Object argument = arguments[index];
            if (argument == null)
            {
                if (types[index].isPrimitive())
                {
                    return false;
                }
                continue;
            }
            Class<?> boxed = box(types[index]);
            if (!boxed.isInstance(argument))
            {
                return false;
            }
        }
        return true;
    }

    private static Class<?> box(Class<?> type)
    {
        if (!type.isPrimitive())
        {
            return type;
        }
        if (type == boolean.class) return Boolean.class;
        if (type == byte.class) return Byte.class;
        if (type == short.class) return Short.class;
        if (type == int.class) return Integer.class;
        if (type == long.class) return Long.class;
        if (type == float.class) return Float.class;
        if (type == double.class) return Double.class;
        if (type == char.class) return Character.class;
        return type;
    }
}
