#!/usr/bin/env -S gjs -m
// Run with: dbus-run-session -- gjs -m tests/status-notifier-dbus.test.js
// Round-trip check: export the tray menu on a real session bus and read it
// back the way a tray host (e.g. the GNOME AppIndicator extension) does.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {MENU_XML, StatusMenu} from '../src/status-notifier.js';

function assertEqual(actual, expected, description) {
    if (actual !== expected)
        throw new Error(`${description}: expected ${expected}, received ${actual}`);
}

const PATH = '/StatusNotifierMenuTest';
const connection = Gio.bus_get_sync(Gio.BusType.SESSION, null);
let exitCount = 0;
const exported = Gio.DBusExportedObject.wrapJSObject(
    MENU_XML,
    new StatusMenu(() => {}, () => exitCount++),
);
exported.export(connection, PATH);

const loop = GLib.MainLoop.new(null, false);
let failure = null;

function call(method, signature, args, replyType) {
    return new Promise((resolve, reject) => {
        connection.call(connection.get_unique_name(), PATH,
            'com.canonical.dbusmenu', method,
            new GLib.Variant(signature, args), new GLib.VariantType(replyType),
            Gio.DBusCallFlags.NONE, -1, null, (source, result) => {
                try {
                    resolve(source.call_finish(result).recursiveUnpack());
                } catch (error) {
                    reject(error);
                }
            });
    });
}

(async () => {
    // AppIndicator asks only for "type" in the layout, then fetches labels.
    const [, layout] = await call('GetLayout', '(iias)',
        [0, -1, ['type', 'children-display']], '(u(ia{sv}av))');
    assertEqual(layout[2].length, 2, 'layout has both items');

    const [groups] = await call('GetGroupProperties', '(aias)',
        [[1, 2], []], '(a(ia{sv}))');
    assertEqual(groups.length, 2, 'group properties has both items');
    assertEqual(groups[0][1].label, 'G13 Control Center', 'first label over D-Bus');
    assertEqual(groups[1][1].label, 'Exit', 'second label over D-Bus');

    const [label] = await call('GetProperty', '(is)', [2, 'label'], '(v)');
    assertEqual(label, 'Exit', 'single property over D-Bus');

    const [needUpdate] = await call('AboutToShow', '(i)', [0], '(b)');
    assertEqual(needUpdate, false, 'AboutToShow over D-Bus');

    const [idErrors] = await call('EventGroup', '(a(isvu))',
        [[[2, 'clicked', new GLib.Variant('s', ''), 0]]], '(ai)');
    assertEqual(idErrors.length, 0, 'EventGroup over D-Bus');
    assertEqual(exitCount, 1, 'exit clicked over D-Bus');

    const [updates, showErrors] = await call('AboutToShowGroup', '(ai)',
        [[1, 99]], '(aiai)');
    assertEqual(updates.length, 0, 'AboutToShowGroup updates');
    assertEqual(showErrors[0], 99, 'AboutToShowGroup errors');
})().catch(error => {
    failure = error;
}).finally(() => loop.quit());

loop.run();
exported.unexport();
if (failure)
    throw failure;
print('status notifier D-Bus tests passed');
