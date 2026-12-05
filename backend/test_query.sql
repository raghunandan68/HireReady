import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from utils.piston_api import execute_code

# Test 1: Simple SELECT
result1 = execute_code('sql', 'SELECT 1 as test;')
print("Test 1 - Simple SELECT:")
print("stdout:", result1.get('stdout', '')[:100])
print("code:", result1.get('code'))

# Test 2: CREATE TABLE + INSERT + SELECT
result2 = execute_code('sql', '''
CREATE TABLE employees(
    id int,
    name varchar(50),
    dept varchar(50),
    salary int
);

INSERT INTO employees VALUES (1,'Alice','HR',70000);
INSERT INTO employees VALUES (2,'Bob','HR',80000);
INSERT INTO employees VALUES (3,'Charlie','IT',90000);
INSERT INTO employees VALUES (4,'David','IT',85000);
INSERT INTO employees VALUES (5,'Eve','IT',95000);

SELECT * FROM employees;
''')
print("\nTest 2 - Full setup + SELECT:")
print("stdout:", result2.get('stdout', '')[:400])
print("code:", result2.get('code'))

# Test 3: Their exact CTE query
result3 = execute_code('sql', '''
with ranked as(
    select e.dept as department,e.name as name,e.salary as salary,
    dense_rank() over(partition by dept order by salary desc) as rnk
    from employees e
   )
select department,name,salary from ranked where rnk=2;
''')
print("\nTest 3 - Their CTE query:")
print("stdout:", result3.get('stdout', '')[:400])
print("code:", result3.get('code'))