package dev.permanentway.bridge;

import dev.permanentway.bridge.export.CreateTrackGraphExporter;
import dev.permanentway.bridge.export.TrackExportDocument;
import dev.permanentway.bridge.export.TrackExporter;
import dev.permanentway.bridge.overlay.LineDocument;
import net.neoforged.fml.loading.FMLPaths;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

/**
 * Holds the optional JourneyMap applier so commands can be registered without
 * loading any JourneyMap classes when the map mod is absent.
 */
public final class BridgeState
{
    /** Implemented by the JourneyMap-specific side of the bridge. */
    public interface Applier
    {
        String apply(LineDocument document) throws Exception;

        void clear();
    }

    private static final long MAX_FILE_BYTES = 8L * 1024 * 1024;
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm:ss");

    private static volatile Applier applier;
    private static volatile TrackExporter trackExporter;
    private static volatile String loadedName;
    private static volatile String loadedDimension;
    private static volatile int loadedOverlays;
    private static volatile String loadedPath;
    private static volatile String loadedAt;

    private BridgeState()
    {
    }

    public static Path defaultPath()
    {
        return FMLPaths.CONFIGDIR.get().resolve("permanent-way").resolve("line.json");
    }

    public static void setApplier(Applier next)
    {
        applier = next;
    }

    public static void setTrackExporter(TrackExporter next)
    {
        trackExporter = next;
    }

    public static boolean hasTrackExporter()
    {
        return trackExporter != null || CreateTrackGraphExporter.isAvailable();
    }

    public static Path trackExportPath()
    {
        return FMLPaths.CONFIGDIR.get().resolve("permanent-way").resolve("track-export.json");
    }

    public static synchronized String exportTrack(Path path) throws Exception
    {
        TrackExporter exporter = trackExporter;
        if (exporter == null)
        {
            exporter = new CreateTrackGraphExporter();
        }
        TrackExportDocument document = exporter.export();
        if (document == null)
        {
            throw new IllegalStateException("The track exporter returned no document.");
        }
        document.validate();
        Path file = path.toAbsolutePath().normalize();
        Files.createDirectories(file.getParent());
        Files.writeString(file, document.toJson(), StandardCharsets.UTF_8);
        PermanentWayBridge.LOGGER.info("Exported {} track points to {}", document.pointCount(), file);
        return "Exported " + document.paths.size() + " track path(s), " + document.pointCount()
                + " point(s) to " + file.getFileName();
    }

    public static boolean hasApplier()
    {
        return applier != null;
    }

    public static synchronized String reload() throws Exception
    {
        return load(defaultPath());
    }

    public static synchronized String load(Path path) throws Exception
    {
        Applier target = applier;
        if (target == null)
        {
            throw new IllegalStateException("JourneyMap is not installed, or its client API has not initialised.");
        }

        Path file = path.toAbsolutePath().normalize();
        if (!Files.isRegularFile(file))
        {
            throw new IllegalArgumentException("No overlay file at " + file + ".");
        }
        if (Files.size(file) > MAX_FILE_BYTES)
        {
            throw new IllegalArgumentException("Overlay file is larger than 8 MB: " + file + ".");
        }

        LineDocument document = LineDocument.parse(Files.readString(file, StandardCharsets.UTF_8));
        String summary = target.apply(document);

        loadedName = document.nameOrDefault();
        loadedDimension = document.dimensionId();
        loadedOverlays = document.overlays.size();
        loadedPath = file.toString();
        loadedAt = LocalTime.now().format(TIME);

        PermanentWayBridge.LOGGER.info("Loaded overlay \"{}\" from {} ({})", loadedName, file, summary);
        return "Loaded \"" + loadedName + "\" — " + summary + " · " + loadedDimension + " · " + file.getFileName();
    }

    public static synchronized String clear()
    {
        Applier target = applier;
        if (target == null)
        {
            throw new IllegalStateException("JourneyMap is not installed, or its client API has not initialised.");
        }
        target.clear();
        loadedName = null;
        loadedDimension = null;
        loadedOverlays = 0;
        loadedPath = null;
        loadedAt = null;
        return "Cleared the Permanent Way overlay.";
    }

    public static String status()
    {
        String exportState = hasTrackExporter() ? "Create track export ready" : "Create not found";
        if (applier == null)
        {
            return "Permanent Way: JourneyMap is missing or its client API has not initialised · "
                    + exportState + ". /pwline export still works with Create.";
        }
        if (loadedAt == null)
        {
            return "Permanent Way: ready. No overlay loaded. Put the exported file at "
                    + defaultPath() + " and run /pwline reload · " + exportState + ".";
        }
        return "Permanent Way: \"" + loadedName + "\" · " + loadedOverlays + " overlay(s) · "
                + loadedDimension + " · loaded " + loadedAt + " from " + loadedPath
                + " · " + exportState + " · export with /pwline export";
    }
}
