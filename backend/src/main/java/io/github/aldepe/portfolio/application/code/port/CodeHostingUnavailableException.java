package io.github.aldepe.portfolio.application.code.port;

public class CodeHostingUnavailableException extends RuntimeException {

    public CodeHostingUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
