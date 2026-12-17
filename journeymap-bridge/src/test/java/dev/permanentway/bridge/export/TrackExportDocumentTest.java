package dev.permanentway.bridge.export;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TrackExportDocumentTest
{
    @Test
    void serialisesTheVersionedDocument()
    {
        TrackExportDocument document = new TrackExportDocument();
        document.name = "Test network";
        document.dimension = "minecraft:the_nether";
        document.source = "Create track graph";

        TrackExportDocument.Path path = new TrackExportDocument.Path();
        path.name = "Main line";
        path.points.add(new TrackExportDocument.Point(10, 64, -20));
        path.points.add(new TrackExportDocument.Point(30, 64, -20));
        document.paths.add(path);

        String json = document.toJson();
        assertTrue(json.contains("\"format\": \"permanent-way-track-export\""));
        assertTrue(json.contains("\"version\": 1"));
        assertTrue(json.contains("\"x\": 10.0"));
        assertEquals(2, document.pointCount());
        document.validate();
    }

    @Test
    void rejectsEmptyOrInvalidPaths()
    {
        TrackExportDocument empty = new TrackExportDocument();
        assertThrows(IllegalArgumentException.class, empty::validate);

        TrackExportDocument onePoint = new TrackExportDocument();
        TrackExportDocument.Path path = new TrackExportDocument.Path();
        path.points.add(new TrackExportDocument.Point(0, 64, 0));
        onePoint.paths.add(path);
        assertThrows(IllegalArgumentException.class, onePoint::validate);

        path.points.add(new TrackExportDocument.Point(Double.NaN, 64, 0));
        assertThrows(IllegalArgumentException.class, onePoint::validate);
    }
}
