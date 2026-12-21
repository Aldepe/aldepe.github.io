package io.github.aldepe.portfolio.infrastructure.web.code;

import io.github.aldepe.portfolio.application.code.GetFeaturedRepositoriesUseCase;
import io.github.aldepe.portfolio.application.code.GetLanguageBreakdownUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Code", description = "My public repositories")
@RestController
@RequestMapping(path = "/api/{version}/code", produces = MediaType.APPLICATION_JSON_VALUE)
class CodeController {

    private final GetFeaturedRepositoriesUseCase featuredRepositories;
    private final GetLanguageBreakdownUseCase languageBreakdown;

    CodeController(GetFeaturedRepositoriesUseCase featuredRepositories,
            GetLanguageBreakdownUseCase languageBreakdown) {
        this.featuredRepositories = featuredRepositories;
        this.languageBreakdown = languageBreakdown;
    }

    @Operation(summary = "Repositories I want to highlight, in my chosen order")
    @GetMapping(path = "/repositories", version = "v1")
    List<RepositoryResponse> repositories() {
        return featuredRepositories.getFeaturedRepositories().stream().map(RepositoryResponse::from).toList();
    }

    @Operation(summary = "Share of code per language across my own repositories",
            description = "Small languages are grouped as \"Other\".")
    @GetMapping(path = "/languages", version = "v1")
    List<LanguageShareResponse> languages() {
        return languageBreakdown.getLanguageBreakdown().stream().map(LanguageShareResponse::from).toList();
    }
}
