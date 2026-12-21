package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

class FakeCodeHostingSource implements CodeHostingSource {

    private final List<CodeRepository> repositories = new ArrayList<>();
    private final Map<String, Map<String, Long>> languages = new HashMap<>();
    private final List<CodeCommit> commits = new ArrayList<>();
    private ContributionCalendar calendar;

    FakeCodeHostingSource with(String name, Instant lastPush, boolean fork, Map<String, Long> repoLanguages) {
        repositories.add(new CodeRepository(name, null, URI.create("https://github.com/me/" + name),
                null, 0, 0, lastPush, null, fork, false));
        languages.put(name, repoLanguages);
        return this;
    }

    FakeCodeHostingSource withCommits(CodeCommit... newCommits) {
        commits.addAll(List.of(newCommits));
        return this;
    }

    FakeCodeHostingSource withCalendar(ContributionCalendar newCalendar) {
        calendar = newCalendar;
        return this;
    }

    @Override
    public List<CodeRepository> publicRepositories() {
        return List.copyOf(repositories);
    }

    @Override
    public Map<String, Long> languagesOf(String repositoryName) {
        return languages.getOrDefault(repositoryName, Map.of());
    }

    @Override
    public List<CodeCommit> recentCommits(int limit) {
        return List.copyOf(commits);
    }

    @Override
    public Optional<ContributionCalendar> contributionCalendar() {
        return Optional.ofNullable(calendar);
    }
}
