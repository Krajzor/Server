
cmake_minimum_required(VERSION 3.16)

project(KeyboardNative LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_executable(keyboard
    main.cpp
    keyboard.cpp
)

if(WIN32)
    target_compile_definitions(keyboard PRIVATE
        WIN32_LEAN_AND_MEAN
        NOMINMAX
    )
endif()
