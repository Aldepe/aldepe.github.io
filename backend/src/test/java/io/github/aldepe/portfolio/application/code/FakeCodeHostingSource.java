package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class FakeCodeHostingSource implements CodeHostingSource {

    private final List<CodeRepository> repositories = new ArrayList<>();
    private final Map<String, Map<String, Long>> languages = new HashMap<>();

    FakeCodeHostingSource with(String name, Instant lastPush, boolean fork, Map<String, Long> repoLanguages) {
        repositories.add(new CodeRepository(name, null, URI.create("https://github.com/me/" + name),
                null, 0, 0, lastPush, null, fork, false));
        languages.put(name, repoLanguages);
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
}
