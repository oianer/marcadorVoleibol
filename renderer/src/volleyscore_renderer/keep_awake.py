"""That Windows does not suspend the computer for inactivity while a video is generated (C7).

The request belongs to the thread that makes it, so each function is called from the one that generates.
The screen can still turn off. Outside Windows it does nothing, so that the tests run anywhere.
"""

import ctypes
import logging
import sys

_log = logging.getLogger(__name__)
_ES_CONTINUOUS = 0x80000000
_ES_SYSTEM_REQUIRED = 0x00000001


def keep_awake() -> None:
    _set(_ES_CONTINUOUS | _ES_SYSTEM_REQUIRED)


def allow_sleep() -> None:
    _set(_ES_CONTINUOUS)


def _set(flags: int) -> bool:
    """`False` if Windows did not accept it, or outside Windows."""
    if sys.platform != "win32":
        return False
    kernel32 = ctypes.WinDLL("kernel32")
    kernel32.SetThreadExecutionState.restype = ctypes.c_uint32
    kernel32.SetThreadExecutionState.argtypes = (ctypes.c_uint32,)
    if kernel32.SetThreadExecutionState(flags) == 0:
        _log.warning("Windows did not accept the execution state %#x", flags)
        return False
    return True
