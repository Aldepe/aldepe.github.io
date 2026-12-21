package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

public class GetRecentCommitsService implements GetRecentCommitsUseCase {

    private final CodeHostingSource source;
    private final int limit;

    public GetRecentCommitsService(CodeHostingSource source, int limit) {
        this.source = Objects.requireNonNull(source);
        this.limit = limit;
    }

    @Override
    public List<CodeCommit> getRecentCommits() {
        // Sorted here too, so the order does not depend on the source.
        return source.recentCommits(limit).stream()
                .sorted(Comparator.comparing(CodeCommit::date).reversed())
                .limit(limit)
                .toList();
    }
}
