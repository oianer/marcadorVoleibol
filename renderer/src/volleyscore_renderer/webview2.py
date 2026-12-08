"""Checks that Windows has WebView2, which shows the interface."""

import ctypes
import webbrowser
import winreg

DOWNLOAD = "https://developer.microsoft.com/microsoft-edge/webview2/"
MISSING = (
    "Para abrir VolleyScore hace falta WebView2, un componente gratuito de Microsoft que no está en este "
    f"equipo.\n\nDescárgalo de:\n{DOWNLOAD}\n(Evergreen Bootstrapper), instálalo y vuelve a abrir "
    "VolleyScore.\n\n¿Quieres abrir esa página ahora?"
)
# https://learn.microsoft.com/microsoft-edge/webview2/concepts/distribution
_CLIENT = r"Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
_KEYS = (
    (winreg.HKEY_LOCAL_MACHINE, rf"SOFTWARE\WOW6432Node\{_CLIENT}"),
    (winreg.HKEY_CURRENT_USER, rf"Software\{_CLIENT}"),
)
_YES_NO_WARNING = 0x4 | 0x30
_YES = 6


def is_installed() -> bool:
    for root, key in _KEYS:
        try:
            with winreg.OpenKey(root, key) as opened:
                version, _ = winreg.QueryValueEx(opened, "pv")
        except OSError:
            continue
        if version and version != "0.0.0.0":
            return True
    return False


def explain_missing() -> None:
    if ctypes.windll.user32.MessageBoxW(None, MISSING, "VolleyScore", _YES_NO_WARNING) == _YES:
        webbrowser.open(DOWNLOAD)
