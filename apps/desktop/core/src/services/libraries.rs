use rusqlite::{Connection, params};
use std::{
    fs,
    path::{Path, PathBuf},
};

use crate::{
    db::{
        DbState,
        repository::{files, libraries, tracks::tracks},
    },
    models::libraries::{Library, NewLibrary, UpdateLibrary},
    services::{errors::CoreError, utils::is_unique_violation_on_path},
    storage::{DataDirs, resolve_data_root},
    utils::files::{Written, copy_file},
};

pub fn create_user_library(conn: &mut Connection, raw_path: String) -> Result<i64, CoreError> {
    let chosen = PathBuf::from(&raw_path);
    let library_root = resolve_data_root(&chosen, "library");

    let dir_existed = library_root.exists();

    DataDirs::under(&library_root)
        .create()
        .map_err(CoreError::Io)?;

    let canonical = match library_root.canonicalize() {
        Ok(p) => p,
        Err(_) => {
            if !dir_existed {
                let _ = std::fs::remove_dir_all(&library_root);
            }
            return Err(CoreError::InvalidPath(raw_path));
        }
    };

    let clean = dunce::simplified(&canonical).to_string_lossy().to_string();

    let tx = conn.transaction()?;

    let has_primary: bool = tx.query_row(
        "SELECT EXISTS(SELECT 1 FROM libraries WHERE is_primary = 1)",
        [],
        |row| row.get(0),
    )?;

    let new_library = NewLibrary {
        path: clean,
        is_primary: !has_primary,
    };

    let id = match libraries::create(&tx, &new_library) {
        Ok(id) => id,
        Err(e) => {
            if !dir_existed {
                let _ = std::fs::remove_dir_all(&canonical);
            }
            return Err(if is_unique_violation_on_path(&e) {
                CoreError::PathAlreadyExists(new_library.path)
            } else {
                e.into()
            });
        }
    };

    if let Err(e) = tx.commit() {
        if !dir_existed {
            let _ = std::fs::remove_dir_all(&canonical);
        }
        return Err(e.into());
    }

    Ok(id)
}

pub fn update_user_library(
    conn: &mut Connection,
    library_id: i64,
    raw_path: String,
) -> Result<(), CoreError> {
    let chosen = PathBuf::from(&raw_path);
    let library_root = resolve_data_root(&chosen, "library");

    let dir_existed = library_root.exists();

    DataDirs::under(&library_root)
        .create()
        .map_err(CoreError::Io)?;

    let canonical = match library_root.canonicalize() {
        Ok(p) => p,
        Err(_) => {
            if !dir_existed {
                let _ = std::fs::remove_dir_all(&library_root);
            }
            return Err(CoreError::InvalidPath(raw_path));
        }
    };

    let clean = dunce::simplified(&canonical).to_string_lossy().to_string();

    let update_library = UpdateLibrary {
        path: Some(clean.clone()),
        ..Default::default()
    };

    let tx = conn.transaction()?;
    if let Err(e) = libraries::update(&tx, library_id, &update_library) {
        if !dir_existed {
            let _ = std::fs::remove_dir_all(&canonical);
        }
        return Err(if is_unique_violation_on_path(&e) {
            CoreError::PathAlreadyExists(clean)
        } else {
            e.into()
        });
    }

    if let Err(e) = tx.commit() {
        if !dir_existed {
            let _ = std::fs::remove_dir_all(&canonical);
        }
        return Err(e.into());
    }

    Ok(())
}

pub fn set_primary_library(conn: &mut Connection, library_id: i64) -> Result<(), CoreError> {
    let tx = conn.transaction()?;

    let exists: bool = tx.query_row(
        "SELECT EXISTS(SELECT 1 FROM libraries WHERE library_id = ?1)",
        params![library_id],
        |row| row.get(0),
    )?;
    if !exists {
        return Err(CoreError::NotFound(library_id));
    }

    libraries::clear_primary(&tx, Some(library_id))?;
    libraries::update(
        &tx,
        library_id,
        &UpdateLibrary {
            is_primary: Some(true),
            ..Default::default()
        },
    )?;

    tx.commit()?;
    Ok(())
}

pub fn resolve_library(conn: &Connection, library_id: Option<i64>) -> Result<Library, CoreError> {
    match library_id {
        Some(id) => libraries::get_by_id(conn, id)?.ok_or_else(|| CoreError::NotFound(id)),
        None => libraries::get_primary(conn)?
            .ok_or_else(|| CoreError::Validation("no primary library".into())),
    }
}

pub fn move_library_files(
    db: &DbState,
    from_library_id: i64,
    to_library_id: i64,
) -> Result<(), CoreError> {
    if from_library_id == to_library_id {
        return Err(CoreError::Validation(
            "source and target libraries must be different".into(),
        ));
    }

    let (from_lib, to_lib, rel_paths) = {
        let conn = db.lock();
        let from = libraries::get_by_id(&conn, from_library_id)?
            .ok_or_else(|| CoreError::NotFound(from_library_id))?;
        let to = libraries::get_by_id(&conn, to_library_id)?
            .ok_or_else(|| CoreError::NotFound(to_library_id))?;
        let paths = files::get_paths_by_library(&conn, from_library_id)?;
        (from, to, paths)
    };

    if rel_paths.is_empty() {
        return Ok(());
    }

    let from_root = Path::new(&from_lib.path);
    let to_root = Path::new(&to_lib.path);

    let mut written = Written::default();
    let mut old_abs_paths = Vec::with_capacity(rel_paths.len());

    for rel in &rel_paths {
        let src = from_root.join(rel);
        let dest = to_root.join(rel);

        written.file(dest.clone());
        copy_file(&src, &dest)?;
        old_abs_paths.push(src);
    }

    {
        let mut conn = db.lock();
        let tx = conn.transaction()?;

        if libraries::get_by_id(&tx, to_library_id)?.is_none() {
            return Err(CoreError::NotFound(to_library_id));
        }

        files::move_to_library(&tx, from_library_id, to_library_id)?;
        tx.commit()?;
    }

    written.keep();

    for old_path in old_abs_paths {
        let _ = fs::remove_file(old_path);
    }

    Ok(())
}

pub fn delete_user_library(db: &DbState, library_id: i64) -> Result<(), CoreError> {
    let (library, rel_paths) = {
        let conn = db.lock();
        let lib = libraries::get_by_id(&conn, library_id)?
            .ok_or_else(|| CoreError::NotFound(library_id))?;

        if lib.is_primary {
            return Err(CoreError::Validation(
                "cannot delete primary library".into(),
            ));
        }

        let paths = files::get_paths_by_library(&conn, library_id)?;
        (lib, paths)
    };

    {
        let mut conn = db.lock();
        let tx = conn.transaction()?;

        libraries::delete(&tx, library_id)?;
        tracks::delete_orphaned_local_tracks(&tx)?;

        tx.commit()?;
    }

    let lib_root = Path::new(&library.path);
    for rel in rel_paths {
        let _ = fs::remove_file(lib_root.join(rel));
    }

    let _ = fs::remove_dir(lib_root);

    Ok(())
}
