package io.github.aldepe.portfolio.infrastructure.cli;

import io.github.aldepe.portfolio.application.post.ImportPostsUseCase;
import io.github.aldepe.portfolio.application.post.ImportPostsUseCase.ImportResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Runs the post import once and lets the app stop. Only active with the "import" profile.
 */
@Component
@Profile("import")
class ImportPostsCommand implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ImportPostsCommand.class);

    private final ImportPostsUseCase importPosts;

    ImportPostsCommand(ImportPostsUseCase importPosts) {
        this.importPosts = importPosts;
    }

    @Override
    public void run(ApplicationArguments args) {
        ImportResult result = importPosts.importPosts();
        log.info("Import finished: {} post(s) read, {} public post(s) saved. Review and commit the posts file.",
                result.read(), result.kept());
    }
}
