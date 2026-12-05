cmake_minimum_required(VERSION 3.20)

project(Server)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_executable(Server
)

target_include_directories(Server PRIVATE
)

target_link_libraries(Gambleware PRIVATE

)