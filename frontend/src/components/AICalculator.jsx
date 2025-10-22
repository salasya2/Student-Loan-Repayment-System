import React, { useState, useRef, useEffect } from "react";
import { chat as chatApi } from "../api/client.js";

/**
 * Process markdown formatting in text
 */
function processMarkdown(text) {
  if (!text) return text;
  
  try {
    let processed = text;
  
    // First, escape HTML characters to prevent XSS
    processed = processed
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
    
    // Convert line breaks to <br> tags first (before other processing)
    processed = processed.replace(/\n/g, '<br>');
    
    // Convert **text** to <strong>text</strong> (bold) - handle multiple consecutive asterisks
    processed = processed.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Convert *text* to <em>text</em> (italic) - but not if it's part of **text**
    processed = processed.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
    
    // Convert `text` to <code>text</code> (inline code)
    processed = processed.replace(/`([^`]+)`/g, '<code class="bg-gray-200 px-1 py-0.5 rounded text-sm font-mono">$1</code>');
    
    return processed;
    
  } catch (error) {
    console.error('Error processing markdown:', error);
    // Return original text with basic HTML escaping if processing fails
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>');
  }
}

/**
 * Get current time in 12-hour format
 */
function getCurrentTime() {
  const now = new Date();
  return now.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit',
    hour12: true 
  });
}

/**
 * AI Calculator component with structured conversation flow
 */
export default function AICalculator() {
  const [messages, setMessages] = useState([
    { 
      role: "assistant", 
      text: "Hello! I'm your AI loan calculator assistant. Let's start by getting your name.",
      timestamp: getCurrentTime()
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationState, setConversationState] = useState({
    step: 'name',
    userData: {
      name: '',
      salary: 0,
      state: '',
      maritalStatus: '',
      hasLoan: false,
      loanBalance: 0,
      interestRate: 0,
      yearsLeft: 0
    }
  });
  const [showResults, setShowResults] = useState(false);
  const [calculationResults, setCalculationResults] = useState(null);
  const [annualContribution, setAnnualContribution] = useState(0);
  const [maxContribution, setMaxContribution] = useState(0);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Comprehensive tax calculation based on state and salary
  const calculateTax = (salary, state, maritalStatus) => {
    // Federal tax brackets for 2024
    const federalBrackets = maritalStatus === 'single' ? [
      { min: 0, max: 11000, rate: 0.10 },
      { min: 11000, max: 44725, rate: 0.12 },
      { min: 44725, max: 95375, rate: 0.22 },
      { min: 95375, max: 182050, rate: 0.24 },
      { min: 182050, max: 231250, rate: 0.32 },
      { min: 231250, max: 578125, rate: 0.35 },
      { min: 578125, max: Infinity, rate: 0.37 }
    ] : [
      { min: 0, max: 22000, rate: 0.10 },
      { min: 22000, max: 89450, rate: 0.12 },
      { min: 89450, max: 190750, rate: 0.22 },
      { min: 190750, max: 364200, rate: 0.24 },
      { min: 364200, max: 462500, rate: 0.32 },
      { min: 462500, max: 693750, rate: 0.35 },
      { min: 693750, max: Infinity, rate: 0.37 }
    ];

    // Calculate federal tax
    let federalTax = 0;
    for (const bracket of federalBrackets) {
      if (salary > bracket.min) {
        const taxableAmount = Math.min(salary, bracket.max) - bracket.min;
        federalTax += taxableAmount * bracket.rate;
      }
    }

    // State tax rates (2024 rates - updated with more accurate rates)
    const stateTaxRates = {
      'alabama': 0.05, 'alaska': 0.00, 'arizona': 0.025, 'arkansas': 0.0475,
      'california': 0.093, 'colorado': 0.044, 'connecticut': 0.06, 'delaware': 0.062,
      'florida': 0.00, 'georgia': 0.0575, 'hawaii': 0.11, 'idaho': 0.06,
      'illinois': 0.0495, 'indiana': 0.0315, 'iowa': 0.06, 'kansas': 0.057,
      'kentucky': 0.045, 'louisiana': 0.042, 'maine': 0.075, 'maryland': 0.0575,
      'massachusetts': 0.05, 'michigan': 0.0425, 'minnesota': 0.098, 'mississippi': 0.05,
      'missouri': 0.054, 'montana': 0.0675, 'nebraska': 0.0684, 'nevada': 0.00,
      'new hampshire': 0.00, 'new jersey': 0.0637, 'new mexico': 0.049, 'new york': 0.065,
      'north carolina': 0.0499, 'north dakota': 0.029, 'ohio': 0.035, 'oklahoma': 0.05,
      'oregon': 0.099, 'pennsylvania': 0.0307, 'rhode island': 0.0599, 'south carolina': 0.07,
      'south dakota': 0.00, 'tennessee': 0.00, 'texas': 0.00, 'utah': 0.0495,
      'vermont': 0.0875, 'virginia': 0.0575, 'washington': 0.00, 'west virginia': 0.065,
      'wisconsin': 0.0765, 'wyoming': 0.00, 'washington dc': 0.08
    };

    const stateTaxRate = stateTaxRates[state.toLowerCase()] || 0.05; // Default 5% if state not found
    const stateTax = salary * stateTaxRate;
    const totalTax = federalTax + stateTax;
    
    return {
      federalTax,
      stateTax,
      totalTax,
      afterTaxSalary: salary - totalTax,
      stateTaxRate
    };
  };

  // Validate name (only letters and spaces)
  const isValidName = (name) => {
    return /^[a-zA-Z\s]+$/.test(name) && name.trim().length >= 2;
  };

  // Validate state (check against list of valid US states)
  const isValidState = (state) => {
    const validStates = [
      'alabama', 'alaska', 'arizona', 'arkansas', 'california', 'colorado',
      'connecticut', 'delaware', 'florida', 'georgia', 'hawaii', 'idaho',
      'illinois', 'indiana', 'iowa', 'kansas', 'kentucky', 'louisiana',
      'maine', 'maryland', 'massachusetts', 'michigan', 'minnesota',
      'mississippi', 'missouri', 'montana', 'nebraska', 'nevada',
      'new hampshire', 'new jersey', 'new mexico', 'new york',
      'north carolina', 'north dakota', 'ohio', 'oklahoma', 'oregon',
      'pennsylvania', 'rhode island', 'south carolina', 'south dakota',
      'tennessee', 'texas', 'utah', 'vermont', 'virginia', 'washington',
      'west virginia', 'wisconsin', 'wyoming', 'washington dc'
    ];
    return validStates.includes(state.toLowerCase());
  };

  // Loan calculation with employer matching
  const calculateLoanPayoff = (loanBalance, interestRate, yearsLeft, afterTaxSalary, contribution = null) => {
    const monthlyInterestRate = interestRate / 100 / 12;
    const totalMonths = yearsLeft * 12;
    
    // Calculate current monthly payment
    const currentMonthlyPayment = loanBalance * (monthlyInterestRate * Math.pow(1 + monthlyInterestRate, totalMonths)) / 
                                  (Math.pow(1 + monthlyInterestRate, totalMonths) - 1);
    
    const currentAnnualPayment = currentMonthlyPayment * 12;
    
    // Use slider value if provided, otherwise calculate max
    const employeeContribution = contribution !== null ? contribution : Math.min(5200, afterTaxSalary * 0.1);
    const employerMatch = Math.min(employeeContribution * 0.5, 5200); // 50% match, max $5200
    const totalAnnualContribution = employeeContribution + employerMatch;
    
    // Calculate new payoff time with increased payment
    const newMonthlyPayment = (currentMonthlyPayment + (totalAnnualContribution / 12));
    
    // Calculate new payoff time (simplified calculation)
    let remainingBalance = loanBalance;
    let monthsToPayoff = 0;
    
    while (remainingBalance > 0 && monthsToPayoff < 300) { // Max 25 years
      const interestPayment = remainingBalance * monthlyInterestRate;
      const principalPayment = newMonthlyPayment - interestPayment;
      remainingBalance -= principalPayment;
      monthsToPayoff++;
      
      if (remainingBalance <= 0) break;
    }
    
    const yearsToPayoff = monthsToPayoff / 12;
    const timeSaved = yearsLeft - yearsToPayoff;
    
    // Calculate interest saved (simplified)
    const totalInterestWithoutMatch = (currentMonthlyPayment * totalMonths) - loanBalance;
    const totalInterestWithMatch = (newMonthlyPayment * monthsToPayoff) - loanBalance;
    const interestSaved = totalInterestWithoutMatch - totalInterestWithMatch;
    
    return {
      currentAnnualPayment,
      employeeContribution,
      employerMatch,
      totalAnnualContribution,
      yearsToPayoff,
      timeSaved,
      interestSaved,
      totalSavings: interestSaved + (employerMatch * yearsToPayoff)
    };
  };

  const sendMessage = async (messageText) => {
    if (!messageText.trim()) return;
    
    const userMessage = { 
      role: "user", 
      text: messageText.trim(), 
      timestamp: getCurrentTime() 
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      // Process the conversation based on current step
      let assistantResponse = "";
      let newState = { ...conversationState };
      
      switch (conversationState.step) {
        case 'name':
          if (!isValidName(messageText.trim())) {
            assistantResponse = "Please enter a valid name (letters and spaces only, at least 2 characters).";
          } else {
            newState.userData.name = messageText.trim();
            newState.step = 'salary';
            assistantResponse = `Nice to meet you, ${newState.userData.name}! What's your annual salary?`;
          }
          break;
          
        case 'salary':
          const salary = parseFloat(messageText.replace(/[,$]/g, ''));
          if (isNaN(salary) || salary <= 0) {
            assistantResponse = "Please enter a valid salary amount (numbers only).";
          } else {
            newState.userData.salary = salary;
            newState.step = 'state';
            assistantResponse = "Great! What state do you live in?";
          }
          break;
          
        case 'state':
          const state = messageText.trim();
          if (!isValidState(state)) {
            assistantResponse = "Please enter a valid US state name (e.g., 'California', 'Texas', 'New York').";
          } else {
            newState.userData.state = state;
            newState.step = 'marital';
            assistantResponse = "Are you single or married? (Please answer 'single' or 'married')";
          }
          break;
          
        case 'marital':
          const maritalStatus = messageText.trim().toLowerCase();
          if (!['single', 'married'].includes(maritalStatus)) {
            assistantResponse = "Please answer 'single' or 'married' only.";
          } else {
            newState.userData.maritalStatus = maritalStatus;
            
            // Calculate tax and show after-tax salary
            const taxInfo = calculateTax(newState.userData.salary, newState.userData.state, maritalStatus);
            
            newState.step = 'loan';
            assistantResponse = `Based on your information in ${newState.userData.state}:\n\n• **Federal Tax**: $${taxInfo.federalTax.toLocaleString()}\n• **State Tax**: $${taxInfo.stateTax.toLocaleString()} (${(taxInfo.stateTaxRate * 100).toFixed(2)}%)\n• **Total Tax**: $${taxInfo.totalTax.toLocaleString()}\n• **Salary After Tax**: **$${taxInfo.afterTaxSalary.toLocaleString()}**\n\nDo you have an education loan? (Please answer 'yes' or 'no')`;
          }
          break;
          
        case 'loan':
          const hasLoan = messageText.trim().toLowerCase();
          if (!['yes', 'no'].includes(hasLoan)) {
            assistantResponse = "Please answer 'yes' or 'no' only.";
          } else {
            newState.userData.hasLoan = hasLoan === 'yes';
            if (hasLoan === 'yes') {
              newState.step = 'loanBalance';
              assistantResponse = "What's your current loan balance?";
            } else {
              // No loan - show basic savings info
              setShowResults(true);
              setCalculationResults({
                type: 'no_loan',
                message: "Since you don't have a loan, you can still benefit from our savings program!"
              });
              assistantResponse = "Since you don't have a loan, you can still benefit from our employee savings program!";
            }
          }
          break;
          
        case 'loanBalance':
          const loanBalance = parseFloat(messageText.replace(/[,$]/g, ''));
          if (isNaN(loanBalance) || loanBalance <= 0) {
            assistantResponse = "Please enter a valid loan balance amount.";
          } else {
            newState.userData.loanBalance = loanBalance;
            newState.step = 'interestRate';
            assistantResponse = "What's your interest rate? (Enter as a percentage, e.g., 5.5 for 5.5%)";
          }
          break;
          
        case 'interestRate':
          const interestRate = parseFloat(messageText.replace('%', ''));
          if (isNaN(interestRate) || interestRate <= 0 || interestRate > 30) {
            assistantResponse = "Please enter a valid interest rate between 0 and 30 percent.";
          } else {
            newState.userData.interestRate = interestRate;
            newState.step = 'yearsLeft';
            assistantResponse = "How many years do you have left to pay off your loan?";
          }
          break;
          
        case 'yearsLeft':
          const yearsLeft = parseFloat(messageText);
          if (isNaN(yearsLeft) || yearsLeft <= 0 || yearsLeft > 30) {
            assistantResponse = "Please enter a valid number of years between 0 and 30.";
          } else {
            newState.userData.yearsLeft = yearsLeft;
            
            // Calculate everything and show results
            const taxInfo = calculateTax(newState.userData.salary, newState.userData.state, newState.userData.maritalStatus);
            const maxContribution = taxInfo.afterTaxSalary; // Maximum is salary after taxes
            setMaxContribution(maxContribution);
            setAnnualContribution(Math.min(5200, maxContribution * 0.1)); // Default to reasonable amount
            
            const loanInfo = calculateLoanPayoff(
              newState.userData.loanBalance,
              newState.userData.interestRate,
              newState.userData.yearsLeft,
              taxInfo.afterTaxSalary,
              maxContribution
            );
            
            setCalculationResults({
              type: 'loan_summary',
              taxInfo,
              loanInfo,
              userData: newState.userData
            });
            setShowResults(true);
            
            assistantResponse = "Perfect! Here's your loan payoff summary. Use the slider below to adjust your annual contribution and see how it affects your savings:";
          }
          break;
      }
      
      setConversationState(newState);
      
      const assistantMessage = { 
        role: "assistant", 
        text: assistantResponse, 
        timestamp: getCurrentTime() 
      };
      setMessages(prev => [...prev, assistantMessage]);
      
    } catch (err) {
      console.error(err);
      const errorMessage = { 
        role: "assistant", 
        text: "Sorry, I had trouble processing that. Please try again.", 
        timestamp: getCurrentTime() 
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = () => {
    sendMessage(input);
  };

  const resetCalculator = () => {
    setMessages([
      { 
        role: "assistant", 
        text: "Hello! I'm your AI loan calculator assistant. Let's start by getting your name.",
        timestamp: getCurrentTime()
      }
    ]);
    setConversationState({
      step: 'name',
      userData: {
        name: '',
        salary: 0,
        state: '',
        maritalStatus: '',
        hasLoan: false,
        loanBalance: 0,
        interestRate: 0,
        yearsLeft: 0
      }
    });
    setShowResults(false);
    setCalculationResults(null);
    setAnnualContribution(0);
    setMaxContribution(0);
  };

  // Handle slider change
  const handleSliderChange = (value) => {
    setAnnualContribution(value);
    
    if (calculationResults && calculationResults.type === 'loan_summary') {
      const taxInfo = calculationResults.taxInfo;
      const userData = calculationResults.userData;
      
      const loanInfo = calculateLoanPayoff(
        userData.loanBalance,
        userData.interestRate,
        userData.yearsLeft,
        taxInfo.afterTaxSalary,
        value
      );
      
      setCalculationResults({
        ...calculationResults,
        loanInfo
      });
    }
  };

  return (
    <div className="ai-calculator-container">
      {/* Calculator Header */}
      <div className="calculator-header">
        <div className="calculator-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Calculator body */}
            <rect x="3" y="2" width="18" height="20" rx="3" fill="#000000" stroke="#333333" strokeWidth="1"/>
            
            {/* Display screen */}
            <rect x="5" y="4" width="14" height="5" rx="1" fill="#1a1a1a" stroke="#444444" strokeWidth="0.5"/>
            <rect x="6" y="5.5" width="12" height="2" fill="#00ff00" opacity="0.8"/>
            
            {/* Button grid */}
            <rect x="5" y="10" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
            <rect x="8.5" y="10" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
            <rect x="12" y="10" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
            <rect x="15.5" y="10" width="3" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
            
            <rect x="5" y="13" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
            <rect x="8.5" y="13" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
            <rect x="12" y="13" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
            <rect x="15.5" y="13" width="3" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
            
            <rect x="5" y="16" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
            <rect x="8.5" y="16" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
            <rect x="12" y="16" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
            <rect x="15.5" y="16" width="3" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
            
            {/* Bottom row */}
            <rect x="5" y="19" width="7.5" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
            <rect x="13" y="19" width="5.5" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
            
            {/* Button labels (numbers) */}
            <text x="6.5" y="11.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">7</text>
            <text x="10" y="11.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">8</text>
            <text x="13.5" y="11.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">9</text>
            <text x="6.5" y="14.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">4</text>
            <text x="10" y="14.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">5</text>
            <text x="13.5" y="14.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">6</text>
            <text x="6.5" y="17.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">1</text>
            <text x="10" y="17.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">2</text>
            <text x="13.5" y="17.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">3</text>
            <text x="8.75" y="20.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">0</text>
          </svg>
        </div>
        <div className="calculator-title-section">
          <h3>AI Loan Calculator</h3>
          <p>Get personalized loan payoff calculations</p>
        </div>
        <button className="reset-button" onClick={resetCalculator}>
          Reset
        </button>
      </div>

      {/* Chat Messages */}
      <div className="chat-messages">
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            <div className="message-bubble">
              {message.role === 'assistant' && (
                <div className="message-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    {/* Calculator body */}
                    <rect x="3" y="2" width="18" height="20" rx="3" fill="#000000" stroke="#333333" strokeWidth="1"/>
                    
                    {/* Display screen */}
                    <rect x="5" y="4" width="14" height="5" rx="1" fill="#1a1a1a" stroke="#444444" strokeWidth="0.5"/>
                    <rect x="6" y="5.5" width="12" height="2" fill="#00ff00" opacity="0.8"/>
                    
                    {/* Button grid */}
                    <rect x="5" y="10" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                    <rect x="8.5" y="10" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                    <rect x="12" y="10" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                    <rect x="15.5" y="10" width="3" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
                    
                    <rect x="5" y="13" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                    <rect x="8.5" y="13" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                    <rect x="12" y="13" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                    <rect x="15.5" y="13" width="3" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
                    
                    <rect x="5" y="16" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                    <rect x="8.5" y="16" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                    <rect x="12" y="16" width="3" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                    <rect x="15.5" y="16" width="3" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
                    
                    {/* Bottom row */}
                    <rect x="5" y="19" width="7.5" height="2.5" rx="0.5" fill="#2a2a2a" stroke="#444444" strokeWidth="0.3"/>
                    <rect x="13" y="19" width="5.5" height="2.5" rx="0.5" fill="#ff6b35" stroke="#ff8c42" strokeWidth="0.3"/>
                    
                    {/* Button labels (numbers) */}
                    <text x="6.5" y="11.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">7</text>
                    <text x="10" y="11.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">8</text>
                    <text x="13.5" y="11.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">9</text>
                    <text x="6.5" y="14.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">4</text>
                    <text x="10" y="14.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">5</text>
                    <text x="13.5" y="14.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">6</text>
                    <text x="6.5" y="17.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">1</text>
                    <text x="10" y="17.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">2</text>
                    <text x="13.5" y="17.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">3</text>
                    <text x="8.75" y="20.3" fontFamily="Arial" fontSize="2" fill="white" textAnchor="middle">0</text>
                  </svg>
                </div>
              )}
              <div className="message-content">
                <div 
                  className="message-text"
                  dangerouslySetInnerHTML={{ __html: processMarkdown(message.text) }} 
                />
              </div>
              <div className="message-timestamp">{message.timestamp}</div>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="message assistant">
            <div className="message-bubble">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Results Display - Show below chat */}
      {showResults && calculationResults && (
        <div className="calculation-results">
          {calculationResults.type === 'loan_summary' ? (
            <div className="results-layout">
              {/* Slider Section */}
              <div className="slider-section">
                <h4>Adjust Your Annual Contribution</h4>
                <div className="slider-container">
                  <label htmlFor="contribution-slider">
                    Annual Contribution: ${annualContribution.toLocaleString()}
                  </label>
                  <input
                    id="contribution-slider"
                    type="range"
                    min="0"
                    max={maxContribution}
                    step="100"
                    value={annualContribution}
                    onChange={(e) => handleSliderChange(parseInt(e.target.value))}
                    className="contribution-slider"
                  />
                  <div className="slider-labels">
                    <span>$0</span>
                    <span>Max: ${maxContribution.toLocaleString()}</span>
                  </div>
                </div>
                
                <div className="contribution-breakdown">
                  <h5>Your Annual Contribution:</h5>
                  <div className="breakdown-item">
                    <span>Your Contribution:</span>
                    <span>${calculationResults.loanInfo.employeeContribution.toLocaleString()}</span>
                  </div>
                  <div className="breakdown-item">
                    <span>Employer Match:</span>
                    <span>${calculationResults.loanInfo.employerMatch.toLocaleString()}</span>
                  </div>
                  <div className="breakdown-item total">
                    <span>Total Annual Contribution:</span>
                    <span>${calculationResults.loanInfo.totalAnnualContribution.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              
              {/* Summary Section */}
              <div className="loan-summary">
                <h4>Loan Payoff Summary</h4>
                
                <div className="summary-item">
                  <span className="label">Current Loan Balance:</span>
                  <span className="value">${calculationResults.userData.loanBalance.toLocaleString()}</span>
                </div>
                
                <div className="summary-item">
                  <span className="label">Years to Pay Off:</span>
                  <span className="value">{calculationResults.loanInfo.yearsToPayoff.toFixed(1)} years</span>
                  <div className="sub-text">vs {calculationResults.userData.yearsLeft} years without match</div>
                </div>
                
                <div className="summary-item">
                  <span className="label">Time Saved:</span>
                  <span className="value time-saved">{calculationResults.loanInfo.timeSaved.toFixed(1)} years</span>
                </div>
                
                <div className="summary-item">
                  <span className="label">Interest Saved:</span>
                  <span className="value">~${calculationResults.loanInfo.interestSaved.toLocaleString()}</span>
                  <div className="sub-text">Estimated at {calculationResults.userData.interestRate}% average interest rate</div>
                </div>
                
                <div className="summary-item">
                  <span className="label">Total Employer Contribution:</span>
                  <span className="value">${(calculationResults.loanInfo.employerMatch * calculationResults.loanInfo.yearsToPayoff).toLocaleString()}</span>
                  <div className="sub-text">Over the life of your loan</div>
                </div>
                
                <div className="total-savings">
                  <div className="total-savings-label">Total Savings</div>
                  <div className="total-savings-amount">${calculationResults.loanInfo.totalSavings.toLocaleString()}</div>
                  <div className="total-savings-desc">Through employer matching and reduced interest</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="no-loan-message">
              <h4>No Loan Detected</h4>
              <p>Since you don't have a student loan, you can still benefit from our employee savings and investment programs!</p>
            </div>
          )}
        </div>
      )}

      {/* Chat Input - Only show if not showing results or if continuing conversation */}
      {(!showResults || conversationState.step !== 'yearsLeft') && (
        <div className="chat-input-container">
          <input
            className="chat-input"
            placeholder="Type your answer..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            disabled={isLoading}
          />
          <button 
            className="send-button"
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
          >
            <span className="send-icon">✈</span>
          </button>
        </div>
      )}
    </div>
  );
}
