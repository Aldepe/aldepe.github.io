package io.github.aldepe.portfolio.application.code;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.aldepe.portfolio.domain.code.CodeCommit;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class GetRecentCommitsServiceTest {

    @Test
    void returnsNewestFirstUpToTheLimit() {
        var source = new FakeCodeHostingSource().withCommits(
                commit("old", "2026-01-01T00:00:00Z"),
                commit("newest", "2026-12-21T00:00:00Z"),
                commit("middle", "2026-06-01T00:00:00Z"));

        List<CodeCommit> commits = new GetRecentCommitsService(source, 2).getRecentCommits();

        assertThat(commits).extracting(CodeCommit::message).containsExactly("newest", "middle");
    }

    private static CodeCommit commit(String message, String date) {
        return new CodeCommit("demo", message, null, Instant.parse(date));
    }
}
