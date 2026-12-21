package io.github.aldepe.portfolio.domain.post;

import java.net.URI;
import java.time.Instant;
import java.util.Objects;

/**
 * A post I published on a social network.
 *
 * @param embedUrl address to show the post inside the site, if the network allows it
 */
public record Post(URI url, URI embedUrl, Instant publishedAt, String text, boolean publiclyVisible) {

    public Post {
        Objects.requireNonNull(url, "url is required");
        Objects.requireNonNull(publishedAt, "publishedAt is required");
        text = text == null ? "" : text.strip();
    }

    /**
     * The start of the text, cut at a word so it fits in a card.
     */
    public String excerpt(int maxLength) {
        if (text.length() <= maxLength) {
            return text;
        }
        int cut = text.lastIndexOf(' ', maxLength);
        return text.substring(0, cut > 0 ? cut : maxLength).stripTrailing() + "...";
    }
}
