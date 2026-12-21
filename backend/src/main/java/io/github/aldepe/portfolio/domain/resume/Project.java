package io.github.aldepe.portfolio.domain.resume;

import java.net.URI;
import java.util.List;
import java.util.Objects;

public record Project(String name, String description, URI url, List<String> keywords) {

    public Project {
        Objects.requireNonNull(name, "name is required");
        keywords = keywords == null ? List.of() : List.copyOf(keywords);
    }
}
