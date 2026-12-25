// Shared by the offline PCH generator and the browser worker.
const CppConfig={
 flags:['clang++','-std=c++23','-fno-exceptions','-O0','-I.'],
 header:[
  'iostream algorithm vector string utility numeric cmath climits cstdint cstdio cstdlib sstream iomanip map set queue stack deque array unordered_map unordered_set functional tuple limits bitset cstring iterator list',
  'memory type_traits cassert string_view optional variant any bit compare concepts numbers ranges span version source_location expected'
 ].join(' ').split(' ').map(s=>'#include <'+s+'>').join('\n')
};
