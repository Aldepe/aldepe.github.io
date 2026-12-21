package io.github.aldepe.portfolio.domain.resume;

import java.net.URI;
import java.util.Objects;

public record SocialProfile(String network, String username, URI url) {

    public SocialProfile {
        Objects.requireNonNull(network, "network is required");
        Objects.requireNonNull(url, "url is required");
    }
}
