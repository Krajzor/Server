
#include "keyboard.h"

#include <iostream>
#include <sstream>
#include <string>

int main() {
    std::string line;

    while (std::getline(std::cin, line)) {
        std::istringstream input(line);

        std::string action;
        std::string code;
        std::string extra;

        input >> action;

        if (action.empty()) {
            std::cout << "ERROR\n" << std::flush;
            continue;
        }

        // EXIT must have no additional fields.
        if (action == "EXIT") {
            if (input >> extra) {
                std::cout << "ERROR\n" << std::flush;
                continue;
            }

            break;
        }

        // RELEASE_ALL must have no additional fields.
        if (action == "RELEASE_ALL") {
            if (input >> extra) {
                std::cout << "ERROR\n" << std::flush;
                continue;
            }

            releaseAllKeys();
            std::cout << "OK\n" << std::flush;
            continue;
        }

        // DOWN and UP require exactly one key code.
        if (!(input >> code) || (input >> extra)) {
            std::cout << "ERROR\n" << std::flush;
            continue;
        }

        bool success = false;

        if (action == "DOWN") {
            success = keyDown(code);
        } else if (action == "UP") {
            success = keyUp(code);
        }

        std::cout << (success ? "OK" : "ERROR")
                  << '\n' << std::flush;
    }

    // Always release held keys when the process exits.
    releaseAllKeys();

    return 0;
}
