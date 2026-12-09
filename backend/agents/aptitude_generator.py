
import random
import string
from fractions import Fraction
from decimal import Decimal, localcontext

OPTION_KEYS = ("A", "B", "C", "D")
QUESTION_COUNT = 10
VALID_DIFFICULTIES = {"easy", "medium", "hard"}

# ==================================================
# NUMBER FORMATTING
# ==================================================

def display(value):

    if not isinstance(value, Fraction):
        return str(value)

    if value.denominator == 1:
        return str(value.numerator)

    denominator = value.denominator

    while denominator % 2 == 0:
        denominator //= 2

    while denominator % 5 == 0:
        denominator //= 5

    if denominator == 1:

        with localcontext() as ctx:
            ctx.prec = 50

            result = (
                Decimal(value.numerator)
                / Decimal(value.denominator)
            )

            return format(result, "f")

    return str(value)

def currency(value):

    value = Fraction(value)

    with localcontext() as ctx:
        ctx.prec = 50

        amount = (
            Decimal(value.numerator)
            / Decimal(value.denominator)
        )

        return f"Rs. {amount:,.2f}"

def day_text(value):

    value = Fraction(value)

    return (
        f"{display(value)} day"
        if value == 1
        else f"{display(value)} days"
    )

# ==================================================
# QUESTION CONSTRUCTION
# ==================================================

def make_question(question, answer, distractors, explanation):

    answer = display(answer)
    choices = [answer]

    for option in distractors:

        option = display(option)

        if option not in choices:
            choices.append(option)

        if len(choices) == 4:
            break

    if len(choices) != 4:
        raise ValueError("Four distinct options are required")

    random.shuffle(choices)

    options = dict(zip(OPTION_KEYS, choices))

    correct_answer = next(
        key for key, value in options.items()
        if value == answer
    )

    return {
        "question": question,
        "options": options,
        "correct_answer": correct_answer,
        "explanation": explanation
    }

def numeric_question(
    question,
    answer,
    explanation,
    unit="",
    distractors=None
):

    answer = Fraction(answer)

    step = max(
        Fraction(1),
        abs(answer) / 10
    )

    candidates = list(distractors or [])

    candidates.extend([
        answer + step,
        answer - step,
        answer + 2 * step,
        answer - 2 * step,
        answer + 3 * step,
        answer + 4 * step
    ])

    valid_candidates = []

    for value in candidates:

        value = Fraction(value)

        if (
            value >= 0
            and value != answer
            and value not in valid_candidates
        ):
            valid_candidates.append(value)

    def format_option(value):

        if unit == " rupees":
            return currency(value)

        if unit == " days":
            return day_text(value)

        return display(value) + unit

    return make_question(
        question,
        format_option(answer),
        [
            format_option(value)
            for value in valid_candidates
        ],
        explanation
    )

# ==================================================
# PERCENTAGES
# ==================================================

def percentages(difficulty):

    number = random.randint(10, 100) * 20

    p = random.choice([
        10, 15, 20, 25, 30, 40, 50
    ])

    q = random.choice([
        10, 20, 25, 30, 40
    ])

    if difficulty == "easy":

        mode = random.randint(1, 4)

        if mode == 1:

            answer = Fraction(number * p, 100)

            return numeric_question(
                f"What is {p}% of {number}?",
                answer,
                f"{number} × {p}/100 "
                f"= {display(answer)}.",
                distractors=[
                    number - answer,
                    number + answer,
                    answer * 2
                ]
            )

        if mode == 2:

            part = Fraction(number * p, 100)

            return numeric_question(
                f"What percentage of {number} "
                f"is {display(part)}?",
                p,
                f"({display(part)} / {number}) "
                f"× 100 = {p}%.",
                "%"
            )

        if mode == 3:

            answer = Fraction(
                number * (100 - p), 100
            )

            return numeric_question(
                f"Decrease {number} by {p}%.",
                answer,
                f"{number} × {100 - p}/100 "
                f"= {display(answer)}.",
                distractors=[
                    number,
                    number - p,
                    Fraction(number * p, 100)
                ]
            )

        answer = Fraction(
            number * (100 + p), 100
        )

        return numeric_question(
            f"Increase {number} by {p}%.",
            answer,
            f"{number} × {100 + p}/100 "
            f"= {display(answer)}.",
            distractors=[
                number + p,
                number,
                Fraction(number * p, 100)
            ]
        )

    # ---------------- MEDIUM ----------------

    if difficulty == "medium":

        mode = random.randint(1, 4)

        if mode == 1:

            answer = (
                Fraction(number)
                * Fraction(100 + p, 100)
                * Fraction(100 - q, 100)
            )

            return numeric_question(
                f"A value of {number} increases "
                f"by {p}% and then decreases "
                f"by {q}%. Find the final value.",
                answer,
                f"Final value = {number} × "
                f"{100 + p}/100 × {100 - q}/100 "
                f"= {display(answer)}.",
                distractors=[
                    Fraction(
                        number * (100 + p - q), 100
                    ),
                    Fraction(number * (100 + p), 100),
                    Fraction(number * (100 - q), 100)
                ]
            )

        if mode == 2:

            final_value = Fraction(
                number * (100 + p), 100
            )

            return numeric_question(
                f"After a {p}% increase, a value "
                f"becomes {display(final_value)}. "
                "Find its original value.",
                number,
                f"Original value = "
                f"{display(final_value)} × "
                f"100/{100 + p} = {number}."
            )

        if mode == 3:

            new_value = Fraction(
                number * (100 + p), 100
            )

            answer = Fraction(
                (new_value - number) * 100,
                new_value
            )

            return numeric_question(
                f"A is {p}% greater than B. "
                "By what percentage is B "
                "less than A?",
                answer,
                f"Let B = {number}. "
                f"A = {display(new_value)}. "
                f"Percentage = "
                f"({display(new_value - number)} / "
                f"{display(new_value)}) × 100 "
                f"= {display(answer)}%.",
                "%",
                distractors=[
                    p,
                    Fraction(p, 2),
                    p * 2
                ]
            )

        answer = Fraction(
            (100 + p) * (100 + q), 100
        ) - 100

        return numeric_question(
            f"A salary increases by {p}% "
            f"and then by {q}%. "
            "Find the total percentage increase.",
            answer,
            f"Total increase = {p} + {q} "
            f"+ ({p} × {q})/100 "
            f"= {display(answer)}%.",
            "%",
            distractors=[
                p + q,
                p,
                q
            ]
        )

    # ---------------- HARD ----------------

    mode = random.randint(1, 4)

    if mode == 1:

        final_value = (
            Fraction(number)
            * Fraction(100 + p, 100)
            * Fraction(100 - q, 100)
        )

        return numeric_question(
            f"A value increases by {p}% and "
            f"then decreases by {q}%. "
            f"The final value is "
            f"{display(final_value)}. "
            "Find the original value.",
            number,
            f"Original value = "
            f"{display(final_value)} ÷ "
            f"({100 + p}/100 × {100 - q}/100) "
            f"= {number}."
        )

    if mode == 2:

        answer = Fraction(p * 100, 100 + p)

        return numeric_question(
            f"The price of a commodity rises "
            f"by {p}%. By what percentage must "
            "consumption decrease to keep "
            "expenditure unchanged?",
            answer,
            f"Required reduction = "
            f"{p} × 100 / {100 + p} "
            f"= {display(answer)}%.",
            "%",
            distractors=[
                p,
                Fraction(p, 2),
                Fraction(p * 100, 100 - p)
            ]
        )

    if mode == 3:

        income = random.randint(20, 100) * 1000

        expense_percent = random.choice([
            50, 60, 70, 80
        ])

        expense = Fraction(
            income * expense_percent, 100
        )

        savings = income - expense

        new_income = Fraction(
            income * (100 + p), 100
        )

        new_expense = expense * Fraction(
            100 + q, 100
        )

        new_savings = new_income - new_expense

        answer = Fraction(
            (new_savings - savings) * 100,
            savings
        )

        direction = (
            "increase" if answer >= 0 else "decrease"
        )

        return numeric_question(
            f"A person earns {currency(income)} "
            f"and spends {expense_percent}% of it. "
            f"Income increases by {p}% and "
            f"expenses increase by {q}%. "
            f"Find the percentage {direction} "
            "in savings.",
            abs(answer),
            f"Original savings = {currency(savings)}. "
            f"New savings = {currency(new_savings)}. "
            f"Percentage {direction} = "
            f"{display(abs(answer))}%.",
            "%"
        )

    answer = Fraction(
        p * 100, 100 - p
    )

    return numeric_question(
        f"A quantity decreases by {p}%. "
        "By what percentage must the reduced "
        "quantity increase to regain "
        "its original value?",
        answer,
        f"Required increase = "
        f"{p} × 100 / {100 - p} "
        f"= {display(answer)}%.",
        "%",
        distractors=[
            p,
            Fraction(p * 100, 100 + p),
            p * 2
        ]
    )

# ==================================================
# PROFIT AND LOSS
# ==================================================

def profit_loss(difficulty):

    cp = random.randint(10, 100) * 100

    profit = random.choice([
        10, 15, 20, 25, 30, 40
    ])

    discount = random.choice([
        10, 15, 20, 25
    ])

    markup = random.choice([
        30, 40, 50, 60, 80
    ])

    if difficulty == "easy":

        mode = random.randint(1, 4)

        if mode == 1:

            sp = Fraction(
                cp * (100 + profit), 100
            )

            return numeric_question(
                f"An article costs {currency(cp)} "
                f"and is sold at a profit of "
                f"{profit}%. Find its selling price.",
                sp,
                f"SP = {cp} × {100 + profit}/100 "
                f"= {currency(sp)}.",
                " rupees"
            )

        if mode == 2:

            sp = Fraction(
                cp * (100 - profit), 100
            )

            return numeric_question(
                f"An article costs {currency(cp)} "
                f"and is sold at a loss of "
                f"{profit}%. Find its selling price.",
                sp,
                f"SP = {cp} × {100 - profit}/100 "
                f"= {currency(sp)}.",
                " rupees"
            )

        if mode == 3:

            sp = Fraction(
                cp * (100 + profit), 100
            )

            return numeric_question(
                f"An article is bought for "
                f"{currency(cp)} and sold for "
                f"{currency(sp)}. "
                "Find the profit percentage.",
                profit,
                f"Profit = {currency(sp - cp)}. "
                f"Profit percentage = "
                f"({display(sp - cp)} / {cp}) × 100 "
                f"= {profit}%.",
                "%"
            )

        sp = Fraction(
            cp * (100 - profit), 100
        )

        return numeric_question(
            f"An article is bought for "
            f"{currency(cp)} and sold for "
            f"{currency(sp)}. "
            "Find the loss percentage.",
            profit,
            f"Loss = {currency(cp - sp)}. "
            f"Loss percentage = "
            f"({display(cp - sp)} / {cp}) × 100 "
            f"= {profit}%.",
            "%"
        )

    # ---------------- MEDIUM ----------------

    if difficulty == "medium":

        mode = random.randint(1, 4)

        if mode == 1:

            mp = Fraction(
                cp * (100 + markup), 100
            )

            sp = mp * Fraction(
                100 - discount, 100
            )

            return numeric_question(
                f"An article costs {currency(cp)}. "
                f"It is marked up by {markup}% "
                f"and sold after a {discount}% "
                "discount. Find its selling price.",
                sp,
                f"Marked price = {currency(mp)}. "
                f"SP = {display(mp)} × "
                f"{100 - discount}/100 "
                f"= {currency(sp)}.",
                " rupees",
                distractors=[
                    mp,
                    Fraction(
                        cp * (100 + markup - discount),
                        100
                    ),
                    Fraction(
                        cp * (100 - discount), 100
                    )
                ]
            )

        if mode == 2:

            sp = Fraction(
                cp * (100 + profit), 100
            )

            return numeric_question(
                f"An article is sold for "
                f"{currency(sp)} at a profit "
                f"of {profit}%. Find its cost price.",
                cp,
                f"CP = {display(sp)} × "
                f"100/{100 + profit} "
                f"= {currency(cp)}.",
                " rupees"
            )

        if mode == 3:

            sp = Fraction(
                cp * (100 - profit), 100
            )

            target_sp = Fraction(
                cp * (100 + markup), 100
            )

            return numeric_question(
                f"An article is sold for "
                f"{currency(sp)} at a loss "
                f"of {profit}%. At what price "
                f"should it be sold to gain "
                f"{markup}%?",
                target_sp,
                f"CP = {display(sp)} × "
                f"100/{100 - profit} "
                f"= {currency(cp)}. "
                f"Required SP = {cp} × "
                f"{100 + markup}/100 "
                f"= {currency(target_sp)}.",
                " rupees"
            )

        first = discount

        second = random.choice([
            5, 10, 15, 20
        ])

        answer = (
            first + second
            - Fraction(first * second, 100)
        )

        return numeric_question(
            f"Two successive discounts of "
            f"{first}% and {second}% are offered. "
            "Find the equivalent single discount.",
            answer,
            f"Equivalent discount = "
            f"{first} + {second} - "
            f"({first} × {second})/100 "
            f"= {display(answer)}%.",
            "%",
            distractors=[
                first + second,
                first,
                second
            ]
        )

    # ---------------- HARD ----------------

    mode = random.randint(1, 3)

    if mode == 1:

        first_discount = random.choice([
            10, 20, 25
        ])

        second_discount = random.choice([
            5, 10, 20
        ])

        mp = Fraction(
            cp * (100 + markup), 100
        )

        sp = (
            mp
            * Fraction(100 - first_discount, 100)
            * Fraction(100 - second_discount, 100)
        )

        return numeric_question(
            f"A shopkeeper marks an article "
            f"{markup}% above its cost price "
            "and allows successive discounts "
            f"of {first_discount}% and "
            f"{second_discount}%. "
            f"The final selling price is "
            f"{currency(sp)}. Find the cost price.",
            cp,
            f"CP = {display(sp)} ÷ "
            f"({100 + markup}/100 × "
            f"{100 - first_discount}/100 × "
            f"{100 - second_discount}/100) "
            f"= {currency(cp)}.",
            " rupees"
        )

    if mode == 2:

        selling_price = cp

        cp1 = Fraction(
            selling_price * 100,
            100 + profit
        )

        cp2 = Fraction(
            selling_price * 100,
            100 - profit
        )

        total_cp = cp1 + cp2

        total_sp = selling_price * 2

        answer = Fraction(
            (total_cp - total_sp) * 100,
            total_cp
        )

        return numeric_question(
            f"Two articles are sold for "
            f"{currency(selling_price)} each. "
            f"One is sold at a profit of "
            f"{profit}% and the other at a loss "
            f"of {profit}%. Find the overall "
            "loss percentage.",
            answer,
            f"For equal selling prices with equal "
            f"profit and loss percentages, "
            f"net loss = {profit}²/100 "
            f"= {display(answer)}%.",
            "%",
            distractors=[
                0,
                profit,
                Fraction(profit, 2)
            ]
        )

    answer = (
        Fraction(
            (100 + profit) * 100,
            100 - discount
        ) - 100
    )

    return numeric_question(
        f"A shopkeeper wants a profit of "
        f"{profit}% after allowing a discount "
        f"of {discount}%. By what percentage "
        "above cost price should the article "
        "be marked?",
        answer,
        f"Required markup = "
        f"[({100 + profit} × 100) / "
        f"{100 - discount}] - 100 "
        f"= {display(answer)}%.",
        "%",
        distractors=[
            profit + discount,
            profit,
            markup
        ]
    )

# ==================================================
# TIME AND WORK
# ==================================================

def time_work(difficulty):

    a = random.choice([
        12, 15, 18, 20, 24, 30, 36, 40
    ])

    b = random.choice([
        10, 12, 15, 20, 24, 30, 40
    ])

    c = random.choice([
        15, 20, 24, 30, 40, 60
    ])

    rate_a = Fraction(1, a)
    rate_b = Fraction(1, b)
    rate_c = Fraction(1, c)

    if difficulty == "easy":

        mode = random.randint(1, 3)

        if mode == 1:

            answer = 1 / (rate_a + rate_b)

            return numeric_question(
                f"A can complete a job in "
                f"{a} days and B in {b} days. "
                "How long will they take "
                "working together?",
                answer,
                f"Combined rate = 1/{a} + 1/{b} "
                f"= {display(rate_a + rate_b)}. "
                f"Time = {day_text(answer)}.",
                " days",
                distractors=[
                    a + b,
                    Fraction(a + b, 2),
                    min(a, b)
                ]
            )

        if mode == 2:

            days = random.randint(2, 5)

            answer = 1 - days * rate_a

            return numeric_question(
                f"A can finish a job in {a} days. "
                f"A works for {days} days. "
                "What fraction of the work remains?",
                answer,
                f"Completed work = {days}/{a}. "
                f"Remaining work = 1 - {days}/{a} "
                f"= {display(answer)}.",
                distractors=[
                    days * rate_a,
                    rate_a,
                    Fraction(1, 2),
                    Fraction(1, 3),
                    Fraction(1, 4)
                ]
            )

        workers = random.choice([
            4, 6, 8, 10
        ])

        new_workers = workers * 2

        answer = Fraction(
            workers * a,
            new_workers
        )

        return numeric_question(
            f"{workers} workers complete a job "
            f"in {a} days. How many days will "
            f"{new_workers} equally efficient "
            "workers take?",
            answer,
            f"Workers × days is constant. "
            f"Time = {workers} × {a} / "
            f"{new_workers} "
            f"= {day_text(answer)}.",
            " days"
        )

    # ---------------- MEDIUM ----------------

    if difficulty == "medium":

        mode = random.randint(1, 3)

        if mode == 1:

            days = random.randint(2, 5)

            completed = days * rate_a

            remaining = 1 - completed

            answer = remaining / (
                rate_a + rate_b
            )

            return numeric_question(
                f"A can finish a job in {a} days "
                f"and B in {b} days. "
                f"A works alone for {days} days, "
                "then B joins A. How many "
                "additional days are needed?",
                answer,
                f"Completed work = {days}/{a}. "
                f"Remaining work = "
                f"{display(remaining)}. "
                f"Combined rate = "
                f"{display(rate_a + rate_b)}. "
                f"Additional time = "
                f"{day_text(answer)}.",
                " days",
                distractors=[
                    answer + days,
                    1 / (rate_a + rate_b),
                    remaining / rate_b
                ]
            )

        if mode == 2:

            together = 1 / (rate_a + rate_b)

            return numeric_question(
                f"A and B together complete a job "
                f"in {day_text(together)}. "
                f"A alone takes {a} days. "
                "How long does B alone take?",
                b,
                f"B's rate = "
                f"1/({display(together)}) - 1/{a} "
                f"= 1/{b}. "
                f"B alone takes {b} days.",
                " days"
            )

        efficiency = random.choice([
            20, 25, 50, 100
        ])

        answer = Fraction(
            a * 100,
            100 + efficiency
        )

        return numeric_question(
            f"A completes a job in {a} days. "
            f"B is {efficiency}% more efficient "
            "than A. How long does B take?",
            answer,
            f"B's efficiency = "
            f"{100 + efficiency}% of A's. "
            f"Time = {a} × 100/"
            f"{100 + efficiency} "
            f"= {day_text(answer)}.",
            " days"
        )

    # ---------------- HARD ----------------

    mode = random.randint(1, 3)

    if mode == 1:

        leave_a = random.randint(1, 3)
        leave_b = random.randint(2, 4)

        combined_rate = (
            rate_a + rate_b + rate_c
        )

        answer = (
            1
            + leave_a * rate_a
            + leave_b * rate_b
        ) / combined_rate

        return numeric_question(
            f"A, B and C can finish a job "
            f"in {a}, {b} and {c} days "
            "respectively. They start together. "
            f"A leaves {day_text(leave_a)} "
            "before completion and "
            f"B leaves {day_text(leave_b)} "
            "before completion. "
            "Find the total time taken.",
            answer,
            f"Let total time be T. "
            f"(T - {leave_a})/{a} + "
            f"(T - {leave_b})/{b} + T/{c} = 1. "
            f"T = (1 + {leave_a}/{a} "
            f"+ {leave_b}/{b}) ÷ "
            f"(1/{a} + 1/{b} + 1/{c}) "
            f"= {day_text(answer)}.",
            " days"
        )

    if mode == 2:

        ab = 1 / (rate_a + rate_b)
        bc = 1 / (rate_b + rate_c)
        ac = 1 / (rate_a + rate_c)

        combined_rate = (
            rate_a + rate_b + rate_c
        )

        answer = 1 / combined_rate

        return numeric_question(
            f"A and B together finish a job "
            f"in {day_text(ab)}, B and C in "
            f"{day_text(bc)}, and A and C in "
            f"{day_text(ac)}. How long will "
            "all three take together?",
            answer,
            f"Add the three pairwise work rates "
            "and divide by 2. "
            f"Combined rate = "
            f"(1/({display(ab)}) + "
            f"1/({display(bc)}) + "
            f"1/({display(ac)}))/2 "
            f"= {display(combined_rate)}. "
            f"Time = {day_text(answer)}.",
            " days",
            distractors=[
                answer / 2,
                answer * 2,
                ab
            ]
        )

    # Pipes and cisterns

    fill_a = random.choice([
        6, 8, 10, 12, 15
    ])

    fill_b = random.choice([
        10, 12, 15, 20
    ])

    drain = random.choice([
        20, 24, 30, 40
    ])

    net_rate = (
        Fraction(1, fill_a)
        + Fraction(1, fill_b)
        - Fraction(1, drain)
    )

    answer = 1 / net_rate

    return numeric_question(
        f"Pipe A fills a tank in {fill_a} hours "
        f"and pipe B fills it in {fill_b} hours. "
        f"A leak empties the full tank in "
        f"{drain} hours. If all operate together, "
        "how long will the empty tank take to fill?",
        answer,
        f"Net filling rate = "
        f"1/{fill_a} + 1/{fill_b} - 1/{drain} "
        f"= {display(net_rate)}. "
        f"Time = {display(answer)} hours.",
        " hours",
        distractors=[
            1 / (
                Fraction(1, fill_a)
                + Fraction(1, fill_b)
            ),
            1 / (
                Fraction(1, fill_a)
                + Fraction(1, fill_b)
                + Fraction(1, drain)
            ),
            fill_a + fill_b
        ]
    )

# ==================================================
# CODING-DECODING
# ==================================================

WORDS = [
    "MARKET", "PENCIL", "GARDEN", "PLANET",
    "SCHOOL", "FLOWER", "ORANGE", "SILVER",
    "BRIGHT", "SUMMER", "WINTER", "FRIEND",
    "PYTHON", "CODING", "SYSTEM", "OBJECT",
    "MOBILE", "NUMBER", "CAMERA", "PUZZLE",
    "DESIGN", "FOREST", "ROCKET", "BOTTLE"
]

def shift_word(word, shift):

    return "".join(
        chr(
            (ord(char) - ord("A") + shift)
            % 26 + ord("A")
        )
        for char in word
    )

def atbash(word):

    return "".join(
        chr(
            ord("Z") - (ord(char) - ord("A"))
        )
        for char in word
    )

def alternating_shift(word, first, second):

    return "".join(
        shift_word(
            char,
            first if index % 2 == 0 else second
        )
        for index, char in enumerate(word)
    )

def coding_decoding(difficulty):

    example1, example2, target = random.sample(
        WORDS, 3
    )

    shift = random.randint(1, 9)

    if difficulty == "easy":

        mode = random.randint(1, 2)

        if mode == 1:

            def encode(word):
                return shift_word(word, shift)

            rule = (
                f"Shift every letter forward by "
                f"{shift} positions, wrapping after Z."
            )

        else:

            def encode(word):
                return shift_word(word, -shift)

            rule = (
                f"Shift every letter backward by "
                f"{shift} positions, wrapping before A."
            )

        question = (
            f"Using this rule: {rule} "
            f"If {example1} becomes "
            f"{encode(example1)}, "
            f"how is {target} coded?"
        )

    elif difficulty == "medium":

        mode = random.choice([
            "atbash",
            "reverse_shift",
            "alternating"
        ])

        if mode == "atbash":

            encode = atbash

            rule = (
                "Replace each letter with its "
                "opposite alphabet letter: "
                "A becomes Z, B becomes Y, and so on."
            )

            hint = (
                "The same alphabet substitution "
                "is applied to each letter."
            )

        elif mode == "reverse_shift":

            def encode(word):
                return shift_word(
                    word[::-1], shift
                )

            rule = (
                f"Reverse the word and shift "
                f"every letter forward by "
                f"{shift} positions."
            )

            hint = (
                "The rule involves reversing "
                "the word and applying a fixed shift."
            )

        else:

            second_shift = shift + 1

            def encode(word):
                return alternating_shift(
                    word, shift, second_shift
                )

            rule = (
                f"Shift letters in odd positions "
                f"by +{shift} and letters in even "
                f"positions by +{second_shift}."
            )

            hint = (
                "Odd and even positions use "
                "different fixed alphabet shifts."
            )

        question = (
            f"In a certain code, {example1} "
            f"becomes {encode(example1)} and "
            f"{example2} becomes "
            f"{encode(example2)}. "
            f"{hint} "
            f"How is {target} coded?"
        )

    else:

        mode = random.choice([
            "reverse_alternating",
            "reverse_atbash"
        ])

        if mode == "reverse_alternating":

            second_shift = random.choice([
                value for value in range(1, 10)
                if value != shift
            ])

            def encode(word):
                return alternating_shift(
                    word[::-1],
                    shift,
                    second_shift
                )

            rule = (
                "Reverse the word first. "
                f"Shift letters in odd positions "
                f"by +{shift} and letters in even "
                f"positions by +{second_shift}."
            )

            hint = (
                "The word is reversed before "
                "different fixed shifts are applied "
                "to odd and even positions."
            )

        else:

            def encode(word):
                return atbash(word[::-1])

            rule = (
                "Reverse the word and replace "
                "each letter with its opposite "
                "alphabet letter."
            )

            hint = (
                "The rule combines reversal "
                "with alphabet substitution."
            )

        question = (
            f"In a certain coding system, "
            f"{example1} is coded as "
            f"{encode(example1)} and "
            f"{example2} is coded as "
            f"{encode(example2)}. "
            f"{hint} "
            f"Determine the code for {target}."
        )

    answer = encode(target)

    distractors = []

    possible_errors = [
        shift_word(target, shift),
        shift_word(target, -shift),
        target[::-1],
        atbash(target),
        answer[::-1]
    ]

    random.shuffle(possible_errors)

    for candidate in possible_errors:

        if (
            candidate != answer
            and candidate not in distractors
        ):
            distractors.append(candidate)

        if len(distractors) == 3:
            break

    while len(distractors) < 3:

        index = random.randrange(len(answer))

        replacement = random.choice(
            string.ascii_uppercase
        )

        candidate = (
            answer[:index]
            + replacement
            + answer[index + 1:]
        )

        if (
            candidate != answer
            and candidate not in distractors
        ):
            distractors.append(candidate)

    return make_question(
        question,
        answer,
        distractors,
        f"Rule: {rule} "
        f"{example1} becomes {encode(example1)}. "
        f"Applying the same rule to {target} "
        f"gives {answer}."
    )

# ==================================================
# TOPIC ROUTER
# ==================================================

TOPIC_GENERATORS = {
    "percentage": percentages,
    "percentages": percentages,

    "profit and loss": profit_loss,
    "profit & loss": profit_loss,
    "profit loss": profit_loss,
    "profit-loss": profit_loss,

    "time and work": time_work,
    "time & work": time_work,
    "time work": time_work,
    "time-work": time_work,

    "coding decoding": coding_decoding,
    "coding-decoding": coding_decoding,
    "coding and decoding": coding_decoding,
    "coding & decoding": coding_decoding
}

# ==================================================
# MAIN DETERMINISTIC GENERATOR
# ==================================================

def generate_deterministic_questions(
    topic,
    difficulty
):

    topic = " ".join(
        topic.strip().lower().split()
    )

    difficulty = difficulty.strip().lower()

    if difficulty not in VALID_DIFFICULTIES:
        raise ValueError("Invalid difficulty")

    generator = TOPIC_GENERATORS.get(topic)

    if generator is None:
        return None

    questions = []
    seen = set()

    for _ in range(500):

        question = generator(difficulty)

        text = " ".join(
            question["question"].casefold().split()
        )

        if text in seen:
            continue

        options = question["options"]

        if set(options.keys()) != set(OPTION_KEYS):
            continue

        if len(set(options.values())) != 4:
            continue

        if question["correct_answer"] not in options:
            continue

        seen.add(text)
        questions.append(question)

        if len(questions) == QUESTION_COUNT:
            return questions

    raise ValueError(
        "Unable to generate 10 distinct questions"
    )