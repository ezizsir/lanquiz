import { deepEqual, equal } from "node:assert/strict";
import { join } from "node:path";
import test from "node:test";

import {
  dataEnv,
  installedFolders,
  packageFolders,
  portCandidates,
  preferredPort,
  teacherEnv
} from "../../../scripts/launcher-lib.mjs";

test("LANQUIZ_PORT wins over PORT, otherwise PORT, otherwise 8000", () => {
  equal(preferredPort({}), 8000);
  equal(preferredPort({ PORT: "8123" }), 8123);
  equal(preferredPort({ LANQUIZ_PORT: "9000", PORT: "8123" }), 9000);
  equal(preferredPort({ PORT: "not-a-port" }), 8000);
  equal(preferredPort({ PORT: "70000" }), 8000);
  equal(preferredPort({ LANQUIZ_PORT: "0", PORT: "8123" }), 8123);
});

test("port candidates start at the preferred port and stop at 65535", () => {
  deepEqual(portCandidates({ PORT: "8000" }, 3), [8000, 8001, 8002]);
  deepEqual(portCandidates({ LANQUIZ_PORT: "8123" }, 3), [8123, 8124, 8125]);
  deepEqual(portCandidates({ PORT: "65534" }, 4), [65534, 65535]);
});

test("data and storage folders live inside the package", () => {
  const folders = packageFolders("/opt/lanquiz");
  deepEqual(folders, {
    data: join("/opt/lanquiz", "data"),
    storage: join("/opt/lanquiz", "storage")
  });
});

test("installed app keeps data and storage in the user profile", () => {
  deepEqual(
    installedFolders({ LOCALAPPDATA: "C:\\Users\\t\\AppData\\Local" }, "win32"),
    {
      data: join("C:\\Users\\t\\AppData\\Local", "lanquiz-nodejs", "Data"),
      storage: join(
        "C:\\Users\\t\\AppData\\Local",
        "lanquiz-nodejs",
        "Data",
        "storage"
      )
    }
  );
  deepEqual(
    installedFolders(
      { HOME: "/home/t", XDG_DATA_HOME: "/home/t/.local/share" },
      "linux"
    ),
    {
      data: join("/home/t/.local/share", "lanquiz-nodejs", "data"),
      storage: join("/home/t/.local/share", "lanquiz-nodejs", "data", "storage")
    }
  );
});

test("installed teacher env keeps user data path and sets storage folder", () => {
  deepEqual(
    teacherEnv({
      dataDir: "C:\\Users\\t\\AppData\\Local\\lanquiz-nodejs\\Data",
      env: {},
      installed: true,
      platform: "win32",
      port: 8000,
      storageDir: "C:\\Users\\t\\AppData\\Local\\lanquiz-nodejs\\Data\\storage"
    }),
    {
      LANQUIZ_STORAGE:
        "C:\\Users\\t\\AppData\\Local\\lanquiz-nodejs\\Data\\storage",
      LANQUIZ_TEACHER_MODE: "1",
      PORT: "8000"
    }
  );
});

test("data folder uses LOCALAPPDATA on Windows and XDG_DATA_HOME elsewhere", () => {
  deepEqual(dataEnv("win32", "C:\\lanquiz\\data"), {
    LOCALAPPDATA: "C:\\lanquiz\\data"
  });
  deepEqual(dataEnv("linux", "/opt/lanquiz/data"), {
    XDG_DATA_HOME: "/opt/lanquiz/data"
  });
});

test("teacher env sets data folder, port and mode; ORIGIN only when asked", () => {
  deepEqual(
    teacherEnv({
      dataDir: "C:\\lanquiz\\data",
      env: {},
      platform: "win32",
      port: 8001
    }),
    {
      LANQUIZ_TEACHER_MODE: "1",
      LOCALAPPDATA: "C:\\lanquiz\\data",
      PORT: "8001"
    }
  );
  deepEqual(
    teacherEnv({
      dataDir: "/home/t/data",
      env: {
        LANQUIZ_ORIGIN: "http://192.168.1.7:8001",
        ORIGIN: "http://stale"
      },
      platform: "linux",
      port: 8001
    }),
    {
      LANQUIZ_TEACHER_MODE: "1",
      ORIGIN: "http://192.168.1.7:8001",
      PORT: "8001",
      XDG_DATA_HOME: "/home/t/data"
    }
  );
});
