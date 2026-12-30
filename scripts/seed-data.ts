// Fictional demo data for ClassHub: two learning centres, their people,
// courses, lessons and assignments. Every name and email here is made up.

export const DEMO_PASSWORD = "classhub-demo-2026";

export type Role = "admin" | "teacher" | "student" | "parent";
export type SeedUser = { email: string; name: string; centre: string; role: Role };

export const centres = [
  { slug: "nile-academy", name: "Nile Academy" },
  { slug: "delta-learning", name: "Delta Learning" },
];

export const users: SeedUser[] = [
  { email: "hoda@classhub.test", name: "Hoda Farid", centre: "nile-academy", role: "admin" },
  { email: "salma@classhub.test", name: "Salma Nabil", centre: "nile-academy", role: "teacher" },
  { email: "omar@classhub.test", name: "Omar Tarek", centre: "nile-academy", role: "student" },
  { email: "laila@classhub.test", name: "Laila Hassan", centre: "nile-academy", role: "student" },
  { email: "mona@classhub.test", name: "Mona Tarek", centre: "nile-academy", role: "parent" },
  { email: "karim@classhub.test", name: "Karim Adel", centre: "delta-learning", role: "teacher" },
  { email: "youssef@classhub.test", name: "Youssef Ali", centre: "delta-learning", role: "student" },
];

/** Mona is Omar's parent. */
export const parentLinks = [{ parent: "mona@classhub.test", student: "omar@classhub.test" }];

type SeedLesson = { title: string; body: string };
type SeedAssignment = { title: string; instructions: string; dueInDays: number };
type SeedCourse = {
  key: string; centre: string; teacher: string; title: string; description: string;
  students: string[]; lessons: SeedLesson[]; assignments: SeedAssignment[];
};

export const courses: SeedCourse[] = [
  {
    key: "nile-python",
    centre: "nile-academy",
    teacher: "salma@classhub.test",
    title: "Python Basics",
    description: "Your first steps in Python: variables, decisions, loops and functions.",
    students: ["omar@classhub.test", "laila@classhub.test"],
    lessons: [
      {
        title: "Variables and Types",
        body: `A variable is a name that points to a value. In Python you create a variable by giving it a value with the equals sign: score = 10 makes a variable called score that holds the number 10.

Python works out the type of a value for you. Whole numbers like 10 are int, numbers with a decimal point like 3.5 are float, text in quotes like "Nile" is str, and True or False are bool. You can check a type with type(score).

Variable names can use letters, digits and underscores, but they cannot start with a digit. Python cares about capital letters, so Score and score are two different variables. Good names say what the value means, for example total_price instead of x.

You can change a variable at any time: score = score + 5 takes the old value, adds 5 and stores the result in score again. A short way to write the same thing is score += 5.

To turn text into a number, use int() or float(). For example int("7") gives the number 7. To turn a number into text, use str(). This matters when you read input from the user, because input() always gives you text.`,
      },
      {
        title: "Conditions with if, elif and else",
        body: `Programs make decisions with if. An if statement checks a condition, and runs the indented lines under it only when the condition is True.

A condition usually compares values. The comparison operators are == (equal), != (not equal), < and > (less and greater than), and <= and >= (less or equal, greater or equal). Remember that = stores a value, while == compares two values.

Use elif to check another condition when the first one was False, and else for everything that is left. Python checks the branches from top to bottom and runs only the first one that is True. For example: if mark >= 90: print("Excellent") elif mark >= 50: print("Pass") else: print("Try again").

You can join conditions with and, or and not. mark >= 50 and mark <= 100 is True only when both parts are True. not finished is True when finished is False.

Indentation is part of Python's grammar. The lines inside an if must be indented by the same amount, usually four spaces. If the indentation is wrong, Python stops with an IndentationError.`,
      },
      {
        title: "Loops with for and while",
        body: `A loop repeats a block of code. Python has two kinds of loop: for and while.

A for loop goes through the items of a sequence one by one. for name in ["Omar", "Laila"]: print(name) prints each name. To repeat something a fixed number of times, use range: for i in range(5) runs five times, with i taking the values 0, 1, 2, 3 and 4. range(1, 11) counts from 1 up to 10; the end number is never included.

A while loop repeats as long as its condition stays True. count = 3 then while count > 0: print(count); count -= 1 prints 3, 2 and 1. If nothing inside the loop ever makes the condition False, the loop never stops: this is called an infinite loop.

break stops a loop straight away, and continue skips the rest of the current turn and moves to the next one. Use them carefully, because they can make a loop harder to read.

A common pattern is the accumulator: start with total = 0 before the loop, add to it inside the loop, and use it after the loop. For example, to add the numbers from 1 to 100, loop over range(1, 101) and add each number to total.`,
      },
      {
        title: "Functions",
        body: `A function is a named block of code that you can run whenever you need it. You define a function with def, a name, brackets and a colon, and the body is indented under it: def greet(): print("Hello").

Functions can take inputs called parameters. def greet(name): print("Hello", name) has one parameter, name. When you call greet("Laila"), the value "Laila" is passed in as name.

A function can send a value back with return. def area(width, height): return width * height gives back the area, so result = area(3, 4) stores 12. A function stops as soon as it reaches return. Printing a value is not the same as returning it: print shows it on the screen, return hands it back to the code that called the function.

Variables created inside a function are local: they exist only while the function runs and cannot be seen outside it. This keeps functions independent from each other.

Good functions do one job and have a clear name, such as calculate_total or is_even. Breaking a big program into small functions makes it easier to read, test and fix.`,
      },
    ],
    assignments: [
      {
        title: "Variables check",
        instructions: "Write a program that stores your name, your city and your favourite subject in three variables, then prints one sentence that uses all three. Hand in your code.",
        dueInDays: -3,
      },
      {
        title: "Times table with a loop",
        instructions: "Ask the user for a number, then use a for loop with range to print its times table from 1 to 12, one line per multiplication. Hand in your code and one example of its output.",
        dueInDays: 2,
      },
      {
        title: "Area calculator function",
        instructions: "Write a function rectangle_area(width, height) that returns the area, and a function that uses it to print the area of three different rectangles. Hand in your code.",
        dueInDays: 6,
      },
    ],
  },
  {
    key: "nile-web",
    centre: "nile-academy",
    teacher: "salma@classhub.test",
    title: "Web Design Basics",
    description: "Build your first web page with HTML and style it with CSS.",
    students: ["laila@classhub.test"],
    lessons: [
      {
        title: "The Structure of an HTML Page",
        body: `HTML describes the structure of a web page with elements. Most elements have an opening tag and a closing tag, like <p> and </p> for a paragraph.

Every page starts with <!DOCTYPE html>, then an <html> element that holds two parts: <head>, with information about the page such as its <title>, and <body>, with everything visitors see.

Headings go from <h1>, the most important, to <h6>. Use one <h1> per page for its main title. Links use <a href="...">, and images use <img src="..." alt="...">, where alt describes the image for people who cannot see it.`,
      },
      {
        title: "Styling with CSS",
        body: `CSS decides how HTML elements look. A CSS rule has a selector, which picks the elements, and declarations in curly brackets, which set properties: p { color: navy; font-size: 18px; }.

You can select elements by tag name (p), by class (.card) or by id (#header). Classes are the most useful, because you can give the same class to many elements.

Colours can be written as names like navy, or as hex codes like #1e3a8a. Always check that text has enough contrast with its background, so everyone can read it.`,
      },
    ],
    assignments: [
      {
        title: "My first page",
        instructions: "Build a page about your favourite place in Egypt with one heading, two paragraphs, one image with alt text and one link. Hand in the HTML.",
        dueInDays: 4,
      },
    ],
  },
  {
    key: "delta-python",
    centre: "delta-learning",
    teacher: "karim@classhub.test",
    title: "Python Basics",
    description: "Delta Learning's Python course for beginners.",
    students: ["youssef@classhub.test"],
    lessons: [
      {
        title: "Lists",
        body: `A list holds many values in order, inside square brackets: colours = ["red", "green", "blue"]. Each item has a position called an index, starting at 0, so colours[0] is "red".

You can add an item to the end of a list with append, and find how many items it has with len. Delta Learning tip: we always name lists in the plural, like colours or scores.`,
      },
      {
        title: "Dictionaries",
        body: `A dictionary stores pairs of keys and values: student = {"name": "Youssef", "grade": 9}. You read a value by its key: student["name"] gives "Youssef".

Dictionaries are useful when each value has a meaning, such as the parts of an address. Delta Learning tip: keys are usually short text in lower case.`,
      },
    ],
    assignments: [
      {
        title: "Shopping list",
        instructions: "Create a list of five items, add one more with append, then print each item on its own line with a for loop.",
        dueInDays: 3,
      },
    ],
  },
];

/** Past work, so the dashboards and later the parent report have something to show. */
export const submissions = [
  { course: "nile-python", assignment: "Variables check", student: "omar@classhub.test",
    body: 'name = "Omar"\ncity = "Cairo"\nsubject = "Maths"\nprint(name, "lives in", city, "and loves", subject)', grade: 85,
    feedback: "Clear names. Try an f-string next time." },
];
