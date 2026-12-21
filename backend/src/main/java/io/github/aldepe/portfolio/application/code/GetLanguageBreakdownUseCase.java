package io.github.aldepe.portfolio.application.code;

import io.github.aldepe.portfolio.domain.code.LanguageShare;
import java.util.List;

public interface GetLanguageBreakdownUseCase {

    List<LanguageShare> getLanguageBreakdown();
}
