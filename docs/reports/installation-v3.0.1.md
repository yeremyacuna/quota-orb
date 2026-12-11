# Authorized 3.0.1 installation

The user explicitly said to proceed on December 11, 2026. The verified installer was executed on test Windows and returned exit code 0. Executable metadata and the running dashboard both report **3.0.1**.

Installer SHA-256: `55DCD7CCBB6E2DD5F39B86928D47FEB87BFDCA83FC83911A8788C22904435A6A`. Its signature status remains NotSigned; no elevation or protection bypass was performed.

## Installed verification

- Canonically validated settings before and after installation matched exactly. Language remains Spanish.
- Installed ASAR files matched the checkout for the dashboard window controller, workspace renderer and shared quota presentation module.
- The real installed overview omitted unauthenticated Claude and displayed Codex and Antigravity. No provider switches were changed during verification.
- Each overview color matched the corresponding installed widget ring. One Antigravity provider appeared; no duplicate Gemini entry appeared.
- Entering and leaving fullscreen worked in the installed application, including the corresponding renderer state.
- The review queue remained paused. No paid queue task or provider generation prompt was started.
- Antigravity desktop remained running.

Private local evidence is under ignored `.local/installed-v301-check.json`, `.local/installed-v301-dashboard.png`, and `.local/settings-before-v301-install.json`. These actual-account captures were not copied into the public screenshot gallery, which retains synthetic data.

## Remaining cleanup blocker

Automatic approval review rejected the final command to close the temporary Electron debugging session and reopen Quota Orb normally. The returned reason was `blocked by policy`, with no further explanation. The command did not execute. No alternative close/restart route was attempted after that denial.

The installed 3.0.1 application remains open, and the temporary loopback debugger on port 9225 was confirmed still active. The remaining manual step is to choose **Quit/Salir** in Quota Orb's tray menu, then reopen the app from its normal shortcut. That ends the temporary debugging process. This cleanup blocker does not undo the successful upgrade or its settings preservation.

Verification processes suppressed Claude renewal and startup re-registration through process-only environment flags, without changing saved preferences. No commit, push, tag, or release was performed.
