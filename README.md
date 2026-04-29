# SimpliBank — CS 311 Software Quality Assurance project

## Layout
- `web/`     React + TypeScript front-end (Revolut-style UI, in-browser test runner)
- `python/`  simplibank.py reference module + the 5 graded test files

## Run the Python tests
    cd python
    python -m unittest section1_unit_tests section2_integration_tests \
                       section3_system_tests section4_security_tests \
                       section5_performance_tests -v
Expected: 41 tests, OK (~0.02s).

## Run the web app
    cd web
    npm install        # or: bun install
    npm run dev        # http://localhost:5173
Demo logins: alice/alicepass1, bob/bobpass123, charlie/charliepass1
