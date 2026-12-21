package io.github.aldepe.portfolio.domain.resume;

import java.net.URI;
import java.util.List;
import java.util.Objects;

public record Basics(
        String name,
        String headline,
        String email,
        URI website,
        String summary,
        String city,
        String countryCode,
        List<SocialProfile> profiles) {

    public Basics {
        Objects.requireNonNull(name, "name is required");
        profiles = profiles == null ? List.of() : List.copyOf(profiles);
    }
}
