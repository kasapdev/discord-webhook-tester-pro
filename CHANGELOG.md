# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [1.0.1] - 2026-09-06

### Fixed

- Fixed the `Ctrl`/`Cmd`+`C` "Copy JSON payload" keyboard shortcut hijacking the browser's native copy command. Because that shortcut is a modifier combo, it was allowed to fire even while typing in a field, so selecting text anywhere on the page (e.g. part of the webhook URL or embed description) and pressing `Ctrl`/`Cmd`+`C` copied the full JSON payload instead of the selected text. The shortcut now checks for an active text selection (in a focused input/textarea or on the page) and, if one exists, lets the native copy proceed instead of overriding it.
