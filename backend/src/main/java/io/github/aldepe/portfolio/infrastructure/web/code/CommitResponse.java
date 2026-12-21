package io.github.aldepe.portfolio.infrastructure.web.code;

import io.github.aldepe.portfolio.domain.code.CodeCommit;
import java.time.Instant;

public record CommitResponse(String repository, String title, String url, Instant date) {

    static CommitResponse from(CodeCommit commit) {
        return new CommitResponse(commit.repository(), commit.title(),
                commit.url() == null ? null : commit.url().toString(), commit.date());
    }
}
