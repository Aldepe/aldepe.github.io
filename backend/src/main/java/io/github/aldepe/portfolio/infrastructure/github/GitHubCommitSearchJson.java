package io.github.aldepe.portfolio.infrastructure.github;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.OffsetDateTime;
import java.util.List;

/**
 * The parts of a commit search answer that the site uses.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GitHubCommitSearchJson(List<Item> items) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Item(@JsonProperty("html_url") String htmlUrl, Commit commit, Repository repository) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Commit(String message, Author author) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Author(OffsetDateTime date) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Repository(String name, @JsonProperty("private") boolean privateRepository) {
    }
}
