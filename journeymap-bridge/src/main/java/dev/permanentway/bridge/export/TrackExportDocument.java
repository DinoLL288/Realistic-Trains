package dev.permanentway.bridge.export;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;

import java.util.ArrayList;
import java.util.List;

/**
 * The file format written by {@code /pwline export} and read by the line page's
 * Import track export button. It has no Minecraft imports so it can be unit
 * tested without a game.
 *
 * <p>Each path is a sampled centreline in block coordinates. The website turns
 * consecutive points into coordinate-defined survey sections and runs its usual
 * calculations; this document intentionally carries no speed verdict.</p>
 */
public final class TrackExportDocument
{
    public static final String FORMAT = "permanent-way-track-export";
    public static final int VERSION = 1;

    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();

    public String format = FORMAT;
    public int version = VERSION;
    public String name;
    public String dimension = "minecraft:overworld";
    public String source;
    public List<Path> paths = new ArrayList<>();

    public static final class Path
    {
        public String name;
        public String id;
        public List<Point> points = new ArrayList<>();
    }

    public static final class Point
    {
        public double x;
        public double y;
        public double z;

        public Point(double x, double y, double z)
        {
            this.x = x;
            this.y = y;
            this.z = z;
        }
    }

    public String toJson()
    {
        return GSON.toJson(this);
    }

    public int pointCount()
    {
        int count = 0;
        for (Path path : paths)
        {
            if (path != null && path.points != null)
            {
                count += path.points.size();
            }
        }
        return count;
    }

    public void validate()
    {
        if (paths == null || paths.isEmpty())
        {
            throw new IllegalArgumentException("No track paths were found. Build track with Create first.");
        }
        for (int pathIndex = 0; pathIndex < paths.size(); pathIndex += 1)
        {
            Path path = paths.get(pathIndex);
            if (path == null || path.points == null || path.points.size() < 2)
            {
                throw new IllegalArgumentException("Track path " + (pathIndex + 1) + " has fewer than two points.");
            }
            for (int pointIndex = 0; pointIndex < path.points.size(); pointIndex += 1)
            {
                Point point = path.points.get(pointIndex);
                if (point == null || !Double.isFinite(point.x) || !Double.isFinite(point.y) || !Double.isFinite(point.z))
                {
                    throw new IllegalArgumentException("Track path " + (pathIndex + 1)
                            + " point " + (pointIndex + 1) + " is not a finite coordinate.");
                }
                if (Math.abs(point.x) > 30_000_000 || Math.abs(point.z) > 30_000_000)
                {
                    throw new IllegalArgumentException("Track path " + (pathIndex + 1)
                            + " point " + (pointIndex + 1) + " is outside the world border.");
                }
            }
        }
    }
}
