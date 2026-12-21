package io.github.aldepe.portfolio.application.resume.port;

public class ResumeUnavailableException extends RuntimeException {

    public ResumeUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
