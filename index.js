
```javascript
const Anthropic = require("@anthropic-ai/sdk");
const readline = require("readline");

const client = new Anthropic();

// Compound interest calculation function
function calculateCompoundInterest(principal, rate, time, compounds) {
  const amount = principal * Math.pow(1 + rate / 100 / compounds, compounds * time);
  const interest = amount - principal;
  return {
    principal,
    rate,
    time,
    compounds,
    finalAmount: parseFloat(amount.toFixed(2)),
    totalInterest: parseFloat(interest.toFixed(2)),
    effectiveAnnualRate: parseFloat(
      ((Math.pow(1 + rate / 100 / compounds, compounds) - 1) * 100).toFixed(4)
    ),
  };
}

// Tool definitions for Claude
const tools = [
  {
    name: "calculate_compound_interest",
    description:
      "Calculate compound interest for an investment. Returns the final amount and total interest earned.",
    input_schema: {
      type: "object",
      properties: {
        principal: {
          type: "number",
          description: "Initial investment amount in dollars",
        },
        annual_rate: {
          type: "number",
          description: "Annual interest rate as a percentage (e.g., 5 for 5%)",
        },
        years: {
          type: "number",
          description: "Investment period in years",
        },
        compounds_per_year: {
          type: "number",
          description:
            "Number of times interest is compounded per year (1=annual, 2=semi-annual, 4=quarterly, 12=monthly, 365=daily)",
          enum: [1, 2, 4, 12, 365],
        },
      },
      required: ["principal", "annual_rate", "years", "compounds_per_year"],
    },
  },
  {
    name: "compare_investments",
    description:
      "Compare multiple investment scenarios with different rates or compounding frequencies",
    input_schema: {
      type: "object",
      properties: {
        principal: {
          type: "number",
          description: "Initial investment amount",
        },
        years: {
          type: "number",
          description: "Investment period in years",
        },
        scenarios: {
          type: "array",
          description: "Array of investment scenarios to compare",
          items: {
            type: "object",
            properties: {
              name: {
                type: "string",
                description: "Name of the investment scenario",
              },
              rate: {
                type: "number",
                description: "Annual interest rate as a percentage",
              },
              compounds_per_year: {
                type: "number",
                enum: [1, 2, 4, 12, 365],
                description: "Compounding frequency",
              },
            },
            required: ["name", "rate", "compounds_per_year"],
          },
        },
      },
      required: ["principal", "years", "scenarios"],
    },
  },
  {
    name: "calculate_required_rate",
    description:
      "Calculate the required annual interest rate to reach a target amount",
    input_schema: {
      type: "object",
      properties: {
        principal: {
          type: "number",
          description: "Initial investment amount",
        },
        target_amount: {
          type: "number",
          description: "Target final amount",
        },
        years: {
          type: "number",
          description: "Investment period in years",
        },
        compounds_per_year: {
          type: "number",
          enum: [1, 2, 4, 12, 365],
          description: "Compounding frequency",
        },
      },
      required: ["principal", "target_amount", "years", "compounds_per_year"],
    },
  },
];

// Process tool calls
function processToolCall(toolName, toolInput) {
  if (toolName === "calculate_compound_interest") {
    return calculateCompoundInterest(
      toolInput.principal,
      toolInput.annual_rate,
      toolInput.years,
      toolInput.compounds_per_year
    );
  } else if (toolName === "compare_investments") {
    const results = [];
    for (const scenario of toolInput.scenarios) {
      const result = calculateCompoundInterest(
        toolInput.principal,
        scenario.rate,
        toolInput.years,
        scenario.compounds_per_year
      );
      results.push({
        ...result,
        scenario_name: scenario.name,
      });
    }
    return results;
  } else if (toolName === "calculate_required_rate") {
    // Binary search for required rate
    let low = 0;
    let high = 100;
    let rate = 5;

    for (let i = 0; i < 50; i++) {
      const mid = (low + high) / 2;
      const amount =
        toolInput.principal *
        Math.pow(
          1 + mid / 100 / toolInput.compounds_per_year,
          toolInput.compounds_per_year * toolInput.years
        );

      if (amount < toolInput.target_amount) {
        low = mid;
      } else {
        high = mid;
      }
      rate = mid;
    }

    const finalAmount =
      toolInput.principal *
      Math.pow(
        1 + rate / 100 / toolInput.compounds_per_year,
        toolInput.compounds_per_year * toolInput.years
      );

    return {
      required_rate: parseFloat(rate.toFixed(4)),
      principal: toolInput.principal,
      target_amount: toolInput.target_amount,
      years: toolInput.years,
      compounds_per_year: toolInput.compounds_per_year,
      actual_final_amount: parseFloat(finalAmount.toFixed(2)),
    };
  }

  return { error: "Unknown tool" };
}

//