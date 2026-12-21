package io.github.aldepe.portfolio.infrastructure.web.resume;

import io.github.aldepe.portfolio.application.resume.GetResumeUseCase;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import io.github.aldepe.portfolio.infrastructure.web.config.LanguageParameter;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Resume", description = "My CV")
@RestController
@RequestMapping("/api/{version}/resume")
class ResumeController {

    private final GetResumeUseCase getResume;
    private final ResumeResponseMapper mapper;

    ResumeController(GetResumeUseCase getResume, ResumeResponseMapper mapper) {
        this.getResume = getResume;
        this.mapper = mapper;
    }

    @Operation(summary = "Get the full CV",
            description = "Jobs and studies come sorted with the most recent first.")
    @ApiResponse(responseCode = "200", description = "The CV")
    @ApiResponse(responseCode = "503", description = "The CV could not be loaded",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                    schema = @Schema(implementation = ProblemDetail.class)))
    @GetMapping(version = "v1", produces = MediaType.APPLICATION_JSON_VALUE)
    ResumeResponse getResume(@LanguageParameter @RequestParam(name = "lang", defaultValue = "en") ContentLanguage language) {
        return mapper.toResponse(getResume.getResume(language));
    }
}
