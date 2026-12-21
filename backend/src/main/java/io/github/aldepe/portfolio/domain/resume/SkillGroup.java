package io.github.aldepe.portfolio.domain.resume;

import java.util.List;
import java.util.Objects;

/**
 * A group of related skills. The level is optional and can be null.
 */
public record SkillGroup(String name, SkillLevel level, List<String> keywords) {

    public SkillGroup {
        Objects.requireNonNull(name, "name is required");
        keywords = keywords == null ? List.of() : List.copyOf(keywords);
    }
}
