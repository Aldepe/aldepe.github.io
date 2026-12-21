package io.github.aldepe.portfolio.application.resume;

import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import io.github.aldepe.portfolio.domain.resume.Resume;

public interface GetResumeUseCase {

    Resume getResume(ContentLanguage language);
}
