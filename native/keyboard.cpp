
#include "keyboard.h"

#include <Windows.h>
#include <string>
#include <unordered_map>

struct KeyInfo {
    WORD vk;
    bool extended;
};

static std::unordered_map<WORD, bool> heldKeys;


static const std::unordered_map<std::string, KeyInfo> keyMap = [] {
    std::unordered_map<std::string, KeyInfo> keys;

    // Letters
    for (char c = 'A'; c <= 'Z'; ++c) {
        keys.emplace("Key" + std::string(1, c), KeyInfo{
            static_cast<WORD>(c), false
        });
    }

    // Number row
    for (char c = '0'; c <= '9'; ++c) {
        keys.emplace("Digit" + std::string(1, c), KeyInfo{
            static_cast<WORD>(c), false
        });
    }

    // Function keys
    for (int i = 1; i <= 12; ++i) {
        keys.emplace("F" + std::to_string(i), KeyInfo{
            static_cast<WORD>(VK_F1 + i - 1), false
        });
    }

    // Main keyboard
    keys.emplace("Escape", KeyInfo{VK_ESCAPE, false});
    keys.emplace("Tab", KeyInfo{VK_TAB, false});
    keys.emplace("Enter", KeyInfo{VK_RETURN, false});
    keys.emplace("Space", KeyInfo{VK_SPACE, false});
    keys.emplace("Backspace", KeyInfo{VK_BACK, false});
    keys.emplace("CapsLock", KeyInfo{VK_CAPITAL, false});

    // Modifiers
    keys.emplace("ShiftLeft", KeyInfo{VK_LSHIFT, false});
    keys.emplace("ShiftRight", KeyInfo{VK_RSHIFT, false});
    keys.emplace("ControlLeft", KeyInfo{VK_LCONTROL, false});
    keys.emplace("ControlRight", KeyInfo{VK_RCONTROL, true});
    keys.emplace("AltLeft", KeyInfo{VK_LMENU, false});
    keys.emplace("AltRight", KeyInfo{VK_RMENU, true});
    keys.emplace("MetaLeft", KeyInfo{VK_LWIN, true});
    keys.emplace("MetaRight", KeyInfo{VK_RWIN, true});

    // Navigation
    keys.emplace("Insert", KeyInfo{VK_INSERT, true});
    keys.emplace("Home", KeyInfo{VK_HOME, true});
    keys.emplace("PageUp", KeyInfo{VK_PRIOR, true});
    keys.emplace("Delete", KeyInfo{VK_DELETE, true});
    keys.emplace("End", KeyInfo{VK_END, true});
    keys.emplace("PageDown", KeyInfo{VK_NEXT, true});

    keys.emplace("ArrowLeft", KeyInfo{VK_LEFT, true});
    keys.emplace("ArrowUp", KeyInfo{VK_UP, true});
    keys.emplace("ArrowDown", KeyInfo{VK_DOWN, true});
    keys.emplace("ArrowRight", KeyInfo{VK_RIGHT, true});

    // Punctuation
    keys.emplace("Backquote", KeyInfo{VK_OEM_3, false});
    keys.emplace("Minus", KeyInfo{VK_OEM_MINUS, false});
    keys.emplace("Equal", KeyInfo{VK_OEM_PLUS, false});
    keys.emplace("BracketLeft", KeyInfo{VK_OEM_4, false});
    keys.emplace("BracketRight", KeyInfo{VK_OEM_6, false});
    keys.emplace("Backslash", KeyInfo{VK_OEM_5, false});
    keys.emplace("Semicolon", KeyInfo{VK_OEM_1, false});
    keys.emplace("Quote", KeyInfo{VK_OEM_7, false});
    keys.emplace("Comma", KeyInfo{VK_OEM_COMMA, false});
    keys.emplace("Period", KeyInfo{VK_OEM_PERIOD, false});
    keys.emplace("Slash", KeyInfo{VK_OEM_2, false});

    // Numeric keypad
    keys.emplace("NumLock", KeyInfo{VK_NUMLOCK, true});
    keys.emplace("NumpadDivide", KeyInfo{VK_DIVIDE, true});
    keys.emplace("NumpadMultiply", KeyInfo{VK_MULTIPLY, false});
    keys.emplace("NumpadSubtract", KeyInfo{VK_SUBTRACT, false});
    keys.emplace("NumpadAdd", KeyInfo{VK_ADD, false});
    keys.emplace("NumpadDecimal", KeyInfo{VK_DECIMAL, true});
    keys.emplace("NumpadEnter", KeyInfo{VK_RETURN, true});

    for (int i = 0; i <= 9; ++i) {
        keys.emplace("Numpad" + std::to_string(i), KeyInfo{
            static_cast<WORD>(VK_NUMPAD0 + i), false
        });
    }

    return keys;
}();

static bool sendKey(WORD vk, bool extended, bool keyUpFlag) {
    INPUT input{};
    input.type = INPUT_KEYBOARD;
    input.ki.wVk = vk;

    if (extended) {
        input.ki.dwFlags |= KEYEVENTF_EXTENDEDKEY;
    }

    if (keyUpFlag) {
        input.ki.dwFlags |= KEYEVENTF_KEYUP;
    }

    return SendInput(1, &input, sizeof(INPUT)) == 1;
}

bool keyDown(const std::string& code) {
    auto it = keyMap.find(code);

    if (it == keyMap.end()) return false;

    WORD vk = it->second.vk;

    if (heldKeys.count(vk)) return true;

    if (!sendKey(vk, it->second.extended, false)) {
        return false;
    }

    heldKeys[vk] = it->second.extended;
    return true;
}

bool keyUp(const std::string& code) {
    auto it = keyMap.find(code);

    if (it == keyMap.end()) return false;

    WORD vk = it->second.vk;

    auto held = heldKeys.find(vk);
    if (held == heldKeys.end()) return true;

    if (!sendKey(vk, held->second, true)) {
        return false;
    }

    heldKeys.erase(held);
    return true;
}

void releaseAllKeys() {
    for (const auto& key : heldKeys) {
        sendKey(key.first, key.second, true);
    }

    heldKeys.clear();
}