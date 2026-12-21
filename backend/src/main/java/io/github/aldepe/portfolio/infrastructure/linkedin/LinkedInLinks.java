package io.github.aldepe.portfolio.infrastructure.linkedin;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Works out the embed address of a LinkedIn post from its normal link.
 */
final class LinkedInLinks {

    private static final String EMBED_BASE = "https://www.linkedin.com/embed/feed/update/";

    // Feed links carry the id as a URN: /feed/update/urn:li:share:123
    private static final Pattern URN = Pattern.compile("urn:li:(share|activity|ugcPost):(\\d+)");

    // "Copy link to post" gives /posts/name_title-activity-123-abcd
    private static final Pattern ACTIVITY_SLUG = Pattern.compile("-activity-(\\d+)");

    private LinkedInLinks() {
    }

    static Optional<URI> embedUrlFor(String postUrl) {
        if (postUrl == null || postUrl.isBlank()) {
            return Optional.empty();
        }
        String decoded = URLDecoder.decode(postUrl, StandardCharsets.UTF_8);
        Matcher urn = URN.matcher(decoded);
        if (urn.find()) {
            return Optional.of(URI.create(EMBED_BASE + urn.group()));
        }
        Matcher slug = ACTIVITY_SLUG.matcher(decoded);
        if (slug.find()) {
            return Optional.of(URI.create(EMBED_BASE + "urn:li:activity:" + slug.group(1)));
        }
        return Optional.empty();
    }
}
