CREATE TABLE track_statuses (
    status_id INTEGER PRIMARY KEY,
    status_name TEXT NOT NULL UNIQUE
) STRICT;

INSERT INTO
    track_statuses (status_id, status_name)
VALUES
    (0, 'processing'),
    (1, 'ready'),
    (2, 'failed'),
    (3, 'published');

CREATE TABLE file_types (
    file_type_id INTEGER PRIMARY KEY,
    file_type_name TEXT NOT NULL UNIQUE
) STRICT;

INSERT INTO
    file_types (file_type_id, file_type_name)
VALUES
    (0, 'audio'),
    (1, 'image'),
    (2, 'waveform');

CREATE TABLE servers (
    server_id INTEGER PRIMARY KEY,
    server_name TEXT NOT NULL,
    server_url TEXT NOT NULL UNIQUE,
    is_active INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0, 1)),
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER))
) STRICT;

CREATE UNIQUE INDEX idx_servers_one_active ON servers (is_active)
WHERE
    is_active = 1;

INSERT INTO
    servers (server_id, server_name, server_url)
VALUES
    (1, 'Zelefy', 'api.zelefy.zeleyy.com');

CREATE TABLE job_kinds (
    job_kind_id INTEGER PRIMARY KEY,
    job_kind_name TEXT NOT NULL UNIQUE
) STRICT;

INSERT INTO
    job_kinds (job_kind_id, job_kind_name)
VALUES
    (0, 'waveform');

CREATE TABLE job_statuses (
    job_status_id INTEGER PRIMARY KEY,
    job_status_name TEXT NOT NULL UNIQUE
) STRICT;

INSERT INTO
    job_statuses (job_status_id, job_status_name)
VALUES
    (0, 'pending'),
    (1, 'running'),
    (2, 'done'),
    (3, 'failed'),
    (4, 'cancelled');

CREATE TABLE jobs (
    job_id INTEGER PRIMARY KEY,
    job_kind_id INTEGER NOT NULL REFERENCES job_kinds (job_kind_id) ON DELETE RESTRICT,
    job_status_id INTEGER NOT NULL DEFAULT 0 REFERENCES job_statuses (job_status_id) ON DELETE RESTRICT,
    --
    payload TEXT NOT NULL DEFAULT '{}' CHECK (json_valid (payload)),
    dedupe_key TEXT,
    --
    priority INTEGER NOT NULL DEFAULT 0,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts >= 1),
    error TEXT,
    --
    run_after INTEGER NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    started_at INTEGER,
    finished_at INTEGER
) STRICT;

CREATE INDEX idx_jobs_claim ON jobs (priority DESC, run_after, job_id)
WHERE
    job_status_id = 0;

CREATE UNIQUE INDEX uq_jobs_dedupe_active ON jobs (job_kind_id, dedupe_key)
WHERE
    job_status_id IN (0, 1)
    AND dedupe_key IS NOT NULL;

CREATE INDEX idx_jobs_kind_status ON jobs (job_kind_id, job_status_id);

--
--
CREATE TABLE libraries (
    library_id INTEGER PRIMARY KEY,
    path TEXT NOT NULL UNIQUE,
    is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER))
) STRICT;

CREATE UNIQUE INDEX uq_libraries_primary ON libraries (is_primary)
WHERE
    is_primary = 1;

--
CREATE TABLE files (
    file_id INTEGER PRIMARY KEY,
    file_type_id INTEGER NOT NULL REFERENCES file_types (file_type_id) ON DELETE RESTRICT,
    --
    library_id INTEGER REFERENCES libraries (library_id) ON DELETE CASCADE,
    path TEXT NOT NULL,
    is_link INTEGER NOT NULL DEFAULT 0 CHECK (is_link IN (0, 1)),
    size_bytes INTEGER NOT NULL,
    hash TEXT,
    --
    last_accessed_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    --
    UNIQUE (library_id, path),
    CHECK ((is_link = 1) = (library_id IS NULL))
) STRICT;

CREATE UNIQUE INDEX uq_files_link_path ON files (path)
WHERE
    library_id IS NULL;

CREATE INDEX idx_files_hash ON files (hash)
WHERE
    hash IS NOT NULL;

--
--
CREATE TABLE profiles (
    profile_id INTEGER PRIMARY KEY,
    display_name TEXT NOT NULL,
    permalink TEXT NOT NULL,
    --
    avatar_file_id INTEGER REFERENCES files (file_id) ON DELETE SET NULL,
    banner_file_id INTEGER REFERENCES files (file_id) ON DELETE SET NULL,
    bio TEXT,
    location TEXT,
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER))
) STRICT;

CREATE INDEX idx_profiles_permalink ON profiles (permalink);

CREATE INDEX idx_profiles_avatar_file ON profiles (avatar_file_id)
WHERE
    avatar_file_id IS NOT NULL;

CREATE INDEX idx_profiles_banner_file ON profiles (banner_file_id)
WHERE
    banner_file_id IS NOT NULL;

INSERT INTO
    profiles (profile_id, display_name, permalink)
VALUES
    (0, "Local User", "local");

--
CREATE TABLE remote_profiles (
    profile_id INTEGER PRIMARY KEY REFERENCES profiles (profile_id) ON DELETE CASCADE,
    server_id INTEGER NOT NULL REFERENCES servers (server_id) ON DELETE CASCADE,
    remote_id BLOB NOT NULL CHECK (length(remote_id) = 16),
    permalink TEXT NOT NULL,
    --
    avatar_url TEXT,
    banner_url TEXT,
    is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
    --
    remote_created_at INTEGER NOT NULL,
    remote_updated_at INTEGER,
    synced_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    --
    followers_count INTEGER NOT NULL DEFAULT 0,
    following_count INTEGER NOT NULL DEFAULT 0,
    tracks_count INTEGER NOT NULL DEFAULT 0,
    --
    UNIQUE (server_id, remote_id),
    UNIQUE (server_id, permalink)
) STRICT;

CREATE INDEX idx_remote_profiles_user_id ON remote_profiles (remote_id);

--
CREATE TABLE profile_social_links (
    profile_id INTEGER NOT NULL REFERENCES profiles (profile_id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    url TEXT NOT NULL,
    position INTEGER NOT NULL,
    PRIMARY KEY (profile_id, platform)
) STRICT,
WITHOUT ROWID;

--
--
CREATE TABLE tracks (
    track_id INTEGER PRIMARY KEY,
    local_uuid BLOB NOT NULL UNIQUE CHECK (length(local_uuid) = 16),
    title TEXT NOT NULL,
    metadata_artist TEXT,
    --
    duration_ms INTEGER NOT NULL,
    genre TEXT,
    bpm INTEGER,
    key_signature TEXT,
    description TEXT,
    --
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER))
) STRICT;

CREATE INDEX idx_tracks_created ON tracks (created_at DESC);

CREATE TABLE remote_tracks (
    track_id INTEGER PRIMARY KEY REFERENCES tracks (track_id) ON DELETE CASCADE,
    server_id INTEGER NOT NULL REFERENCES servers (server_id) ON DELETE CASCADE,
    remote_id BLOB NOT NULL CHECK (length(remote_id) = 16),
    user_id BLOB NOT NULL CHECK (length(user_id) = 16),
    profile_id INTEGER REFERENCES profiles (profile_id) ON DELETE SET NULL,
    --
    permalink TEXT NOT NULL,
    audio_url TEXT,
    cover_url TEXT,
    waveform_url TEXT,
    is_private INTEGER NOT NULL DEFAULT 0 CHECK (is_private IN (0, 1)),
    --
    status_id INTEGER NULL REFERENCES track_statuses (status_id) ON DELETE RESTRICT,
    processing_error TEXT,
    --
    plays_count INTEGER NOT NULL DEFAULT 0,
    likes_count INTEGER NOT NULL DEFAULT 0,
    reposts_count INTEGER NOT NULL DEFAULT 0,
    comments_count INTEGER NOT NULL DEFAULT 0,
    --
    remote_created_at INTEGER NOT NULL,
    remote_updated_at INTEGER,
    synced_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    --
    UNIQUE (server_id, remote_id)
) STRICT;

CREATE INDEX idx_remote_tracks_profile ON remote_tracks (profile_id);

CREATE TABLE track_files (
    track_id INTEGER NOT NULL REFERENCES tracks (track_id) ON DELETE CASCADE,
    file_id INTEGER NOT NULL REFERENCES files (file_id) ON DELETE CASCADE,
    file_type_id INTEGER NOT NULL REFERENCES file_types (file_type_id) ON DELETE RESTRICT,
    --
    PRIMARY KEY (track_id, file_id),
    UNIQUE (track_id, file_type_id)
) STRICT,
WITHOUT ROWID;

CREATE INDEX idx_track_files_file ON track_files (file_id);

--
CREATE TABLE track_artists (
    track_id INTEGER NOT NULL REFERENCES tracks (track_id) ON DELETE CASCADE,
    profile_id INTEGER NOT NULL REFERENCES profiles (profile_id) ON DELETE CASCADE,
    PRIMARY KEY (track_id, profile_id)
) STRICT,
WITHOUT ROWID;

CREATE INDEX idx_track_artists_profile ON track_artists (profile_id);

CREATE TABLE track_likes (
    profile_id INTEGER NOT NULL REFERENCES profiles (profile_id) ON DELETE CASCADE,
    track_id INTEGER NOT NULL REFERENCES tracks (track_id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (profile_id, track_id)
) STRICT,
WITHOUT ROWID;

--
--
CREATE TABLE playlists (
    playlist_id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    cover_file_id INTEGER REFERENCES files (file_id) ON DELETE SET NULL,
    description TEXT,
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER))
) STRICT;

CREATE INDEX idx_playlists_cover_file ON playlists (cover_file_id)
WHERE
    cover_file_id IS NOT NULL;

CREATE TABLE remote_playlists (
    playlist_id INTEGER PRIMARY KEY REFERENCES playlists (playlist_id) ON DELETE CASCADE,
    server_id INTEGER NOT NULL REFERENCES servers (server_id) ON DELETE CASCADE,
    remote_id BLOB NOT NULL CHECK (length(remote_id) = 16),
    user_id BLOB NOT NULL CHECK (length(user_id) = 16),
    profile_id INTEGER REFERENCES profiles (profile_id) ON DELETE SET NULL,
    --
    permalink TEXT NOT NULL,
    cover_url TEXT,
    is_album INTEGER NOT NULL DEFAULT 0 CHECK (is_album IN (0, 1)),
    is_private INTEGER NOT NULL DEFAULT 0 CHECK (is_private IN (0, 1)),
    --
    remote_created_at INTEGER NOT NULL,
    remote_updated_at INTEGER,
    synced_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    --
    UNIQUE (server_id, remote_id)
) STRICT;

CREATE INDEX idx_remote_playlists_profile ON remote_playlists (profile_id);

CREATE TABLE playlist_tracks (
    playlist_id INTEGER NOT NULL REFERENCES playlists (playlist_id) ON DELETE CASCADE,
    track_id INTEGER NOT NULL REFERENCES tracks (track_id) ON DELETE CASCADE,
    position REAL NOT NULL,
    added_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    PRIMARY KEY (playlist_id, track_id)
) STRICT,
WITHOUT ROWID;

CREATE INDEX idx_playlist_tracks_order ON playlist_tracks (playlist_id, position);

CREATE INDEX idx_playlist_tracks_track ON playlist_tracks (track_id);

--
CREATE TABLE play_history (
    history_id INTEGER PRIMARY KEY,
    profile_id INTEGER NOT NULL DEFAULT 0 REFERENCES profiles (profile_id) ON DELETE CASCADE,
    track_id INTEGER NOT NULL REFERENCES tracks (track_id) ON DELETE CASCADE,
    played_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    listened_ms INTEGER NOT NULL DEFAULT 0 CHECK (listened_ms >= 0)
) STRICT;

CREATE INDEX idx_play_history_profile_played ON play_history (profile_id, played_at DESC, history_id DESC);

CREATE INDEX idx_play_history_track ON play_history (track_id);

-- ============================================================================
-- FULL-TEXT SEARCH (FTS5) & TRIGGERS
-- ============================================================================
--
-- Profiles
CREATE VIRTUAL TABLE profiles_fts USING fts5 (
    permalink,
    display_name,
    content = 'profiles',
    content_rowid = 'profile_id',
    tokenize = 'trigram'
);

INSERT INTO
    profiles_fts (profiles_fts)
VALUES
    ('rebuild');

CREATE TRIGGER profiles_fts_ai
AFTER INSERT ON profiles
BEGIN
INSERT INTO
    profiles_fts (rowid, permalink, display_name)
VALUES
    (new.profile_id, new.permalink, new.display_name);

END;

CREATE TRIGGER profiles_fts_ad
AFTER DELETE ON profiles
BEGIN
INSERT INTO
    profiles_fts (profiles_fts, rowid, permalink, display_name)
VALUES
    (
        'delete',
        old.profile_id,
        old.permalink,
        old.display_name
    );

END;

CREATE TRIGGER profiles_fts_au
AFTER UPDATE OF permalink,
display_name ON profiles
BEGIN
INSERT INTO
    profiles_fts (profiles_fts, rowid, permalink, display_name)
VALUES
    (
        'delete',
        old.profile_id,
        old.permalink,
        old.display_name
    );

INSERT INTO
    profiles_fts (rowid, permalink, display_name)
VALUES
    (new.profile_id, new.permalink, new.display_name);

END;

--
-- Tracks
CREATE VIRTUAL TABLE tracks_fts USING fts5 (
    title,
    metadata_artist,
    content = 'tracks',
    content_rowid = 'track_id',
    tokenize = 'trigram'
);

INSERT INTO
    tracks_fts (tracks_fts)
VALUES
    ('rebuild');

CREATE TRIGGER tracks_fts_ai
AFTER INSERT ON tracks
BEGIN
INSERT INTO
    tracks_fts (rowid, title, metadata_artist)
VALUES
    (new.track_id, new.title, new.metadata_artist);

END;

CREATE TRIGGER tracks_fts_ad
AFTER DELETE ON tracks
BEGIN
INSERT INTO
    tracks_fts (tracks_fts, rowid, title, metadata_artist)
VALUES
    (
        'delete',
        old.track_id,
        old.title,
        old.metadata_artist
    );

END;

CREATE TRIGGER tracks_fts_au
AFTER UPDATE OF title,
metadata_artist ON tracks
BEGIN
INSERT INTO
    tracks_fts (tracks_fts, rowid, title, metadata_artist)
VALUES
    (
        'delete',
        old.track_id,
        old.title,
        old.metadata_artist
    );

INSERT INTO
    tracks_fts (rowid, title, metadata_artist)
VALUES
    (new.track_id, new.title, new.metadata_artist);

END;

--
-- Playlists
CREATE VIRTUAL TABLE playlists_fts USING fts5 (
    title,
    content = 'playlists',
    content_rowid = 'playlist_id',
    tokenize = 'trigram'
);

INSERT INTO
    playlists_fts (playlists_fts)
VALUES
    ('rebuild');

CREATE TRIGGER playlists_fts_ai
AFTER INSERT ON playlists
BEGIN
INSERT INTO
    playlists_fts (rowid, title)
VALUES
    (new.playlist_id, new.title);

END;

CREATE TRIGGER playlists_fts_ad
AFTER DELETE ON playlists
BEGIN
INSERT INTO
    playlists_fts (playlists_fts, rowid, title)
VALUES
    ('delete', old.playlist_id, old.title);

END;

CREATE TRIGGER playlists_fts_au
AFTER UPDATE OF title ON playlists
BEGIN
INSERT INTO
    playlists_fts (playlists_fts, rowid, title)
VALUES
    ('delete', old.playlist_id, old.title);

INSERT INTO
    playlists_fts (rowid, title)
VALUES
    (new.playlist_id, new.title);

END;

-- ============================================================================
-- VIEWS
-- ============================================================================
CREATE VIEW v_files_resolved AS
SELECT
    f.file_id,
    f.file_type_id,
    f.library_id,
    f.is_link,
    f.size_bytes,
    f.hash,
    f.last_accessed_at,
    f.created_at,
    CASE
        WHEN f.library_id IS NULL THEN f.path
        ELSE rtrim(l.path, '/\') || '/' || ltrim(f.path, '/\')
    END AS full_path
FROM
    files f
    LEFT JOIN libraries l ON l.library_id = f.library_id;
