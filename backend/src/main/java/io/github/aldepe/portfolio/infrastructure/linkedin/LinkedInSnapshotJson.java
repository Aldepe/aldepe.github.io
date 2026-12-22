package io.github.aldepe.portfolio.infrastructure.linkedin;

import java.util.List;
import java.util.Map;

/**
 * One page of a member snapshot. Each page holds one element with rows of named values.
 */
public record LinkedInSnapshotJson(Paging paging, List<Element> elements) {

    public record Paging(List<Link> links) {
    }

    public record Link(String rel, String href) {
    }

    public record Element(String snapshotDomain, List<Map<String, String>> snapshotData) {
    }

    List<Map<String, String>> rows() {
        if (elements == null) {
            return List.of();
        }
        return elements.stream()
                .filter(element -> element.snapshotData() != null)
                .flatMap(element -> element.snapshotData().stream())
                .toList();
    }

    boolean hasNextPage() {
        return paging != null && paging.links() != null
                && paging.links().stream().anyMatch(link -> "next".equals(link.rel()));
    }
}
