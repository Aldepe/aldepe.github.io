package io.github.aldepe.portfolio.infrastructure.web.post;

import io.github.aldepe.portfolio.application.post.GetRecentPostsUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Posts", description = "My recent LinkedIn posts")
@RestController
@RequestMapping(path = "/api/{version}/posts", produces = MediaType.APPLICATION_JSON_VALUE)
class PostController {

    private final GetRecentPostsUseCase recentPosts;

    PostController(GetRecentPostsUseCase recentPosts) {
        this.recentPosts = recentPosts;
    }

    @Operation(summary = "My most recent public posts, newest first",
            description = "Each post has an embed address to show it inside the site, when LinkedIn allows it.")
    @GetMapping(version = "v1")
    List<PostResponse> recentPosts() {
        return recentPosts.getRecentPosts().stream().map(PostResponse::from).toList();
    }
}
