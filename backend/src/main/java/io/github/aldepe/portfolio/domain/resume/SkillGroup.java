package io.github.aldepe.portfolio.domain.resume;

import java.util.List;
import java.util.Objects;

public record SkillGroup(String name, List<String> keywords) {

    public SkillGroup {
        Objects.requireNonNull(name, "name is required");
        keywords = keywords == null ? List.of() : List.copyOf(keywords);
    }
}
