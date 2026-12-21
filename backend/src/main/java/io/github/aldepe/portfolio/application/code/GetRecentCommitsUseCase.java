package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.domain.code.CodeCommit;
import java.util.List;

public interface GetRecentCommitsUseCase {

    List<CodeCommit> getRecentCommits();
}
