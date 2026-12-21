package io.github.aldepe.portfolio.domain.code;

import java.net.URI;
import java.time.Instant;
import java.util.Objects;

public record CodeCommit(String repository, String message, URI url, Instant date) {

    public CodeCommit {
        Objects.requireNonNull(repository, "repository is required");
        Objects.requireNonNull(message, "message is required");
        Objects.requireNonNull(date, "date is required");
    }

    /**
     * The first line of the message, which is what people read in a list.
     */
    public String title() {
        int lineBreak = message.indexOf('\n');
        return (lineBreak < 0 ? message : message.substring(0, lineBreak)).strip();
    }
}
