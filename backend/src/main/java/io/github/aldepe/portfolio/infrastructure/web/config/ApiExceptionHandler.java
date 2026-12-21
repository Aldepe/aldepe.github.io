package io.github.aldepe.portfolio.infrastructure.web.config;

import io.github.aldepe.portfolio.application.code.port.CodeHostingUnavailableException;
import io.github.aldepe.portfolio.application.resume.port.ResumeUnavailableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Turns errors into RFC 9457 problem details. The parent class already covers
 * the standard Spring errors (bad version, not found, wrong method...).
 */
@RestControllerAdvice
class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ResumeUnavailableException.class)
    ProblemDetail handleResumeUnavailable(ResumeUnavailableException e) {
        // The real cause stays in the logs. Callers only need to know it failed.
        log.error("CV could not be loaded", e);
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.SERVICE_UNAVAILABLE, "The CV is not available right now. Try again later.");
        problem.setTitle("CV not available");
        return problem;
    }

    @ExceptionHandler(CodeHostingUnavailableException.class)
    ProblemDetail handleCodeHostingUnavailable(CodeHostingUnavailableException e) {
        log.warn("Code host data not available: {}", e.getMessage());
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.SERVICE_UNAVAILABLE, "Repository data is not available right now. Try again later.");
        problem.setTitle("Repository data not available");
        return problem;
    }
}
