#!/usr/bin/env -S gjs -m

import GLib from 'gi://GLib';

import {
    AutostartEntry,
    autostartEntryContents,
    BACKGROUND_OPTION,
    defaultLaunchCommand,
    INSTALLED_COMMAND,
    quoteExecArgument,
} from '../src/autostart.js';

function assertEqual(actual, expected, description) {
    if (actual !== expected)
        throw new Error(`${description}: expected ${expected}, received ${actual}`);
}

function assertThrows(callback, errorType, description) {
    try {
        callback();
    } catch (error) {
        if (error instanceof errorType)
            return;

        throw new Error(`${description}: threw ${error}`);
    }

    throw new Error(`${description}: did not throw`);
}

function readEntry(contents) {
    const keyFile = new GLib.KeyFile();
    keyFile.load_from_data(contents, contents.length, GLib.KeyFileFlags.NONE);
    return keyFile;
}

assertEqual(BACKGROUND_OPTION, 'background', 'exports the background option');
assertEqual(quoteExecArgument('gjs'), 'gjs', 'leaves plain arguments unquoted');
assertEqual(
    quoteExecArgument('/home/me/My G13/main.js'),
    '"/home/me/My G13/main.js"',
    'quotes arguments with spaces',
);
assertEqual(
    quoteExecArgument('a"b$c`d\\e'),
    '"a\\"b\\$c\\`d\\\\e"',
    'escapes reserved characters inside quotes',
);
assertEqual(quoteExecArgument('100%'), '100%%', 'escapes field codes');
assertEqual(quoteExecArgument(''), '""', 'quotes empty arguments');

assertEqual(
    defaultLaunchCommand(() => '/usr/bin/g13-control-center').join(' '),
    INSTALLED_COMMAND,
    'launches the installed command when it is on PATH',
);
const sourceCommand = defaultLaunchCommand(() => null);
assertEqual(sourceCommand[0], 'gjs', 'falls back to gjs from source');
assertEqual(sourceCommand[1], '-m', 'runs the source entry as a module');
assertEqual(
    sourceCommand[2].endsWith('/src/main.js'),
    true,
    'points at the source main script',
);

assertThrows(() => autostartEntryContents([]), TypeError, 'rejects an empty command');
const entry = readEntry(autostartEntryContents(['gjs', '-m', '/opt/g 13/main.js']));
assertEqual(entry.get_string('Desktop Entry', 'Type'), 'Application', 'writes the entry type');
assertEqual(
    entry.get_string('Desktop Entry', 'Exec'),
    'gjs -m "/opt/g 13/main.js" --background',
    'starts in the background',
);
assertEqual(
    entry.get_boolean('Desktop Entry', 'X-GNOME-Autostart-enabled'),
    true,
    'marks the entry enabled for GNOME',
);

const directory = GLib.dir_make_tmp('g13-autostart-XXXXXX');
const path = GLib.build_filenamev([directory, 'autostart', 'entry.desktop']);
const autostart = new AutostartEntry({path, command: [INSTALLED_COMMAND]});

assertEqual(autostart.enabled, false, 'is disabled without an entry');
autostart.setEnabled(false);
assertEqual(autostart.enabled, false, 'disabling without an entry is harmless');
autostart.setEnabled(true);
assertEqual(autostart.enabled, true, 'enables by writing the entry');
assertEqual(
    readEntry(new TextDecoder().decode(GLib.file_get_contents(path)[1]))
        .get_string('Desktop Entry', 'Exec'),
    'g13-control-center --background',
    'saves the installed command',
);
autostart.setEnabled(false);
assertEqual(autostart.enabled, false, 'disables by removing the entry');
assertEqual(GLib.file_test(path, GLib.FileTest.EXISTS), false, 'removes the entry file');

GLib.file_set_contents(path, '[Desktop Entry]\nType=Application\nHidden=true\n');
assertEqual(autostart.enabled, false, 'respects Hidden=true');
GLib.file_set_contents(
    path,
    '[Desktop Entry]\nType=Application\nX-GNOME-Autostart-enabled=false\n',
);
assertEqual(autostart.enabled, false, 'respects a GNOME-disabled entry');
GLib.file_set_contents(path, '[Desktop Entry]\nType=Application\n');
assertEqual(autostart.enabled, true, 'treats a plain entry as enabled');

const blockedParent = GLib.build_filenamev([directory, 'not-a-directory']);
GLib.file_set_contents(blockedParent, '');
const blocked = new AutostartEntry({
    path: GLib.build_filenamev([blockedParent, 'entry.desktop']),
    command: [INSTALLED_COMMAND],
});
assertThrows(() => blocked.setEnabled(true), Error, 'reports an unwritable location');

const defaultEntry = new AutostartEntry();
assertEqual(
    defaultEntry.path,
    GLib.build_filenamev([
        GLib.get_user_config_dir(),
        'autostart',
        'io.github.aretedriver.G13ControlCenter.desktop',
    ]),
    'uses the XDG autostart directory',
);

GLib.unlink(path);
GLib.unlink(blockedParent);
GLib.rmdir(GLib.build_filenamev([directory, 'autostart']));
GLib.rmdir(directory);

print('autostart tests passed');
