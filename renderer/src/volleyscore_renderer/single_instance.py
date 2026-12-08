"""Only one window: two could overwrite the same project (G4)."""

import ctypes
import logging
from collections.abc import Callable
from ctypes import wintypes
from threading import Thread

_log = logging.getLogger(__name__)
NAME = "Local\\VolleyScore"
_ERROR_ALREADY_EXISTS = 183
_INFINITE = 0xFFFFFFFF
_WAIT_OBJECT_0 = 0
_ANY_PROCESS = 0xFFFFFFFF
_SW_RESTORE = 9

_kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
_user32 = ctypes.WinDLL("user32")
_kernel32.CreateEventW.restype = wintypes.HANDLE
_kernel32.CreateEventW.argtypes = (wintypes.LPVOID, wintypes.BOOL, wintypes.BOOL, wintypes.LPCWSTR)
_kernel32.SetEvent.argtypes = _kernel32.CloseHandle.argtypes = (wintypes.HANDLE,)
_kernel32.WaitForSingleObject.argtypes = (wintypes.HANDLE, wintypes.DWORD)
_user32.AllowSetForegroundWindow.argtypes = (wintypes.DWORD,)
_user32.IsIconic.argtypes = _user32.SetForegroundWindow.argtypes = (wintypes.HWND,)
_user32.ShowWindow.argtypes = (wintypes.HWND, ctypes.c_int)


class SingleInstance:
    """A Windows event: whoever creates it is the first, and the others use it to call that one."""

    def __init__(self, name: str = NAME):
        self._event = _kernel32.CreateEventW(None, False, False, name)
        if not self._event:
            raise ctypes.WinError(ctypes.get_last_error())
        self.is_first = ctypes.get_last_error() != _ERROR_ALREADY_EXISTS

    def call_first(self) -> None:
        # Windows only lets a program come to the front if the one in front allows it.
        _user32.AllowSetForegroundWindow(_ANY_PROCESS)
        _kernel32.SetEvent(self._event)

    def on_call(self, action: Callable[[], None]) -> None:
        def wait() -> None:
            while _kernel32.WaitForSingleObject(self._event, _INFINITE) == _WAIT_OBJECT_0:
                try:
                    action()
                except Exception:
                    _log.exception("Could not show the window")

        Thread(target=wait, daemon=True).start()

    def close(self) -> None:
        _kernel32.CloseHandle(self._event)


def bring_to_front(handle: int) -> None:
    if _user32.IsIconic(handle):
        _user32.ShowWindow(handle, _SW_RESTORE)
    _user32.SetForegroundWindow(handle)
