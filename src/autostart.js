import GLib from 'gi://GLib';

import {APPLICATION_ID, APPLICATION_NAME} from './application.js';

export const BACKGROUND_OPTION = 'background';
export const INSTALLED_COMMAND = 'g13-control-center';

const DESKTOP_ENTRY_GROUP = 'Desktop Entry';
const EXEC_RESERVED_CHARACTERS = /[\s"'\\><~|&;$*?#()`]/;

function defaultAutostartPath() {
    return GLib.build_filenamev([
        GLib.get_user_config_dir(),
        'autostart',
        `${APPLICATION_ID}.desktop`,
    ]);
}

function sourceMainScript() {
    const [modulePath] = GLib.filename_from_uri(import.meta.url);
    return GLib.build_filenamev([GLib.path_get_dirname(modulePath), 'main.js']);
}

export function defaultLaunchCommand(findProgram = GLib.find_program_in_path) {
    if (findProgram(INSTALLED_COMMAND))
        return [INSTALLED_COMMAND];

    return ['gjs', '-m', sourceMainScript()];
}

export function quoteExecArgument(argument) {
    if (argument.length > 0 && !EXEC_RESERVED_CHARACTERS.test(argument))
        return argument.replaceAll('%', '%%');

    const escaped = argument
        .replace(/[\\"`$]/g, character => `\\${character}`)
        .replaceAll('%', '%%');
    return `"${escaped}"`;
}

export function autostartEntryContents(command) {
    if (!Array.isArray(command) || command.length === 0)
        throw new TypeError('command must be a non-empty array');

    const exec = [...command, `--${BACKGROUND_OPTION}`]
        .map(quoteExecArgument)
        .join(' ');
    const keyFile = new GLib.KeyFile();

    keyFile.set_string(DESKTOP_ENTRY_GROUP, 'Type', 'Application');
    keyFile.set_string(DESKTOP_ENTRY_GROUP, 'Name', APPLICATION_NAME);
    keyFile.set_string(
        DESKTOP_ENTRY_GROUP,
        'Comment',
        'Run G13 mappings in the background after login',
    );
    keyFile.set_string(DESKTOP_ENTRY_GROUP, 'Exec', exec);
    keyFile.set_string(DESKTOP_ENTRY_GROUP, 'Icon', 'input-gaming-symbolic');
    keyFile.set_boolean(DESKTOP_ENTRY_GROUP, 'Terminal', false);
    keyFile.set_boolean(DESKTOP_ENTRY_GROUP, 'NoDisplay', true);
    keyFile.set_boolean(DESKTOP_ENTRY_GROUP, 'X-GNOME-Autostart-enabled', true);

    const [contents] = keyFile.to_data();
    return contents;
}

function readBoolean(keyFile, key, fallback) {
    try {
        return keyFile.get_boolean(DESKTOP_ENTRY_GROUP, key);
    } catch {
        return fallback;
    }
}

export class AutostartEntry {
    constructor({
        path = defaultAutostartPath(),
        command = defaultLaunchCommand(),
    } = {}) {
        this.path = path;
        this.command = command;
    }

    get enabled() {
        const keyFile = new GLib.KeyFile();

        try {
            keyFile.load_from_file(this.path, GLib.KeyFileFlags.NONE);
        } catch {
            return false;
        }

        return !readBoolean(keyFile, 'Hidden', false) &&
            readBoolean(keyFile, 'X-GNOME-Autostart-enabled', true);
    }

    setEnabled(enabled) {
        if (enabled) {
            const directory = GLib.path_get_dirname(this.path);

            if (GLib.mkdir_with_parents(directory, 0o700) < 0)
                throw new Error(`Unable to create ${directory}`);

            if (!GLib.file_set_contents(
                this.path,
                autostartEntryContents(this.command),
            ))
                throw new Error(`Unable to save ${this.path}`);

            return;
        }

        if (
            GLib.file_test(this.path, GLib.FileTest.EXISTS) &&
            GLib.unlink(this.path) !== 0
        )
            throw new Error(`Unable to remove ${this.path}`);
    }
}
