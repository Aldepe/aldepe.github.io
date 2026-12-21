package io.github.aldepe.portfolio.application.resume.port;

import io.github.aldepe.portfolio.domain.resume.Resume;

/**
 * Where the CV comes from. The application does not care if it is a file,
 * a URL or anything else.
 */
public interface ResumeSource {

    /**
     * @throws ResumeUnavailableException if the CV cannot be read
     */
    Resume load();
}
