package io.github.aldepe.portfolio.infrastructure.config;

import io.github.aldepe.portfolio.application.resume.GetResumeService;
import io.github.aldepe.portfolio.application.resume.GetResumeUseCase;
import io.github.aldepe.portfolio.application.resume.port.ResumeSource;
import io.github.aldepe.portfolio.infrastructure.resume.jsonresume.JsonResumeFileSource;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.ObjectMapper;

/**
 * Wires the resume use case with its adapters. The application layer has no
 * Spring annotations, so the beans are created here.
 */
@Configuration
@EnableConfigurationProperties(ResumeProperties.class)
class ResumeConfiguration {

    @Bean
    ResumeSource resumeSource(ResumeProperties properties, ObjectMapper objectMapper) {
        return new JsonResumeFileSource(properties.files(), objectMapper);
    }

    @Bean
    GetResumeUseCase getResumeUseCase(ResumeSource resumeSource) {
        return new GetResumeService(resumeSource);
    }
}
