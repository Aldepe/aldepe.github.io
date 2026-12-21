package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import java.util.List;

public interface GetFeaturedRepositoriesUseCase {

    List<CodeRepository> getFeaturedRepositories(ContentLanguage language);
}
