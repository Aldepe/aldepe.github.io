package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.util.List;

public interface GetFeaturedRepositoriesUseCase {

    List<CodeRepository> getFeaturedRepositories();
}
