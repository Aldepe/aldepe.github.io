package io.github.aldepe.portfolio.infrastructure.code;

import java.util.Optional;

/**
 * Keeps the last good snapshot somewhere that survives a restart.
 */
public interface CodeSnapshotStore {

    Optional<CodeSnapshot> load();

    void save(CodeSnapshot snapshot);
}
