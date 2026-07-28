(function () {
  var menuButton = document.querySelector('[data-menu-button]');
  var menu = document.querySelector('[data-menu]');

  if (menuButton && menu) {
    var menuHeader = menuButton.closest('.site-header');
    if (menuHeader) menuHeader.classList.add('is-menu-enhanced');

    function setMenuOpen(isOpen) {
      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
      menu.classList.toggle('is-open', isOpen);
    }

    menuButton.addEventListener('click', function () {
      var isOpen = menuButton.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });

    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenuOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        menuButton.focus();
      }
    });
  }

  var copyButton = document.querySelector('[data-copy-url]');
  if (copyButton) {
    var copyStatus = document.querySelector('[data-copy-status]');
    copyButton.addEventListener('click', function () {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        var unsupportedMessage = '자동 복사를 지원하지 않는 브라우저입니다. 주소창에서 주소를 복사해 주세요.';
        if (copyStatus) copyStatus.textContent = unsupportedMessage;
        copyButton.textContent = '주소창에서 복사해 주세요';
        return;
      }
      navigator.clipboard.writeText(window.location.href).then(function () {
        copyButton.textContent = '주소를 복사했어요';
        if (copyStatus) copyStatus.textContent = '글 주소를 클립보드에 복사했습니다.';
        window.setTimeout(function () {
          copyButton.textContent = '글 주소 복사';
        }, 1800);
      }).catch(function () {
        copyButton.textContent = '복사하지 못했어요';
        if (copyStatus) copyStatus.textContent = '주소를 복사하지 못했습니다. 주소창에서 직접 복사해 주세요.';
      });
    });
  }

  function revealResult(result) {
    result.hidden = false;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    result.scrollIntoView({behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest'});
  }

  var checklist = document.querySelectorAll('[data-check-item]');
  checklist.forEach(function (item) {
    item.addEventListener('change', function () {
      var label = item.closest('label');
      if (label) {
        label.classList.toggle('is-checked', item.checked);
      }
    });
  });

  var calculator = document.querySelector('[data-avenuel-calculator]');
  if (calculator) {
    calculator.addEventListener('submit', function (event) {
      event.preventDefault();
      var thresholds = JSON.parse(calculator.getAttribute('data-thresholds'));
      var onlineRate = Number(calculator.getAttribute('data-online-rate')) / 100;
      var onlineCap = Number(calculator.getAttribute('data-online-cap'));
      var requiredDays = Number(calculator.getAttribute('data-common-days'));
      var requiredGroups = Number(calculator.getAttribute('data-common-groups'));
      var offline = Math.max(0, Number(calculator.elements.offline.value) || 0);
      var online = Math.max(0, Number(calculator.elements.online.value) || 0);
      var days = Math.max(0, Number(calculator.elements.days.value) || 0);
      var groups = Math.max(0, Number(calculator.elements.groups.value) || 0);
      var consent = calculator.elements.consent.checked;
      var designated = calculator.elements.storeType.value === 'designated';
      var orangeThreshold = designated ? thresholds.orange_designated : thresholds.orange_general;
      var recognizedOnline = Math.min(online * onlineRate, onlineCap);
      var greenAmount = offline + recognizedOnline;
      var grade = '';
      var nextText = '';

      if (offline >= thresholds.emerald) {
        grade = 'EMERALD';
        nextText = 'BLACK은 상위 777명 기준이므로 고정 금액으로 계산할 수 없습니다.';
      } else if (offline >= thresholds.sapphire) {
        grade = 'SAPPHIRE';
        nextText = 'EMERALD 금액 기준까지 오프라인 인정액 ' + formatAmount(thresholds.emerald - offline) + '만원이 남았습니다.';
      } else if (offline >= thresholds.purple) {
        grade = 'PURPLE';
        nextText = 'SAPPHIRE 금액 기준까지 오프라인 인정액 ' + formatAmount(thresholds.sapphire - offline) + '만원이 남았습니다.';
      } else if (offline >= orangeThreshold) {
        grade = 'ORANGE';
        nextText = 'PURPLE 금액 기준까지 오프라인 인정액 ' + formatAmount(thresholds.purple - offline) + '만원이 남았습니다.';
      } else if (greenAmount >= thresholds.green) {
        grade = 'GREEN';
        nextText = 'ORANGE는 온라인 실적을 더하지 않고 오프라인 인정액으로만 봅니다. 금액 기준까지 ' + formatAmount(orangeThreshold - offline) + '만원이 남았습니다.';
      } else {
        nextText = 'GREEN 금액 기준까지 인정액 ' + formatAmount(thresholds.green - greenAmount) + '만원이 남았습니다.';
      }

      var missing = [];
      if (!consent) missing.push('L.POINT 제3자 마케팅 정보 제공 동의 확인');
      if (days < requiredDays) missing.push('오프라인 구매일수 ' + formatAmount(requiredDays - days) + '일');
      if (groups < requiredGroups) missing.push('오프라인 상품군 ' + formatAmount(requiredGroups - groups) + '개');
      var result = calculator.querySelector('[data-calculator-result]');
      var heading = grade ? '금액 조건상 ' + grade + ' 구간입니다.' : '아직 GREEN 금액 기준 전입니다.';
      var conditionText = missing.length
        ? '<p><strong>공통 조건에서 더 확인할 것</strong><br>' + missing.join(' · ') + '</p>'
        : '<p><strong>입력한 공통 조건</strong><br>구매일수·상품군·동의 확인을 충족했습니다.</p>';
      result.innerHTML = '<strong>' + heading + '</strong>' +
        '<p>GREEN 계산용 인정액 ' + formatAmount(greenAmount) + '만원 = 오프라인 ' + formatAmount(offline) + '만원 + 온라인 인정 ' + formatAmount(recognizedOnline) + '만원</p>' +
        '<p>' + nextText + '</p>' + conditionText +
        '<small>이 결과는 입력값을 공식 금액 기준에 대입한 참고값이며 실제 선정 결과가 아닙니다.</small>';
      revealResult(result);
    });
  }

  var decisionCalculators = document.querySelectorAll('[data-decision-calculator]');

  function decisionTierName(label) {
    return label.replace(/\s*공개 조건$/, '').replace(/\s*조건$/, '');
  }

  decisionCalculators.forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var config = JSON.parse(form.getAttribute('data-decision-config'));
      var values = {};
      var missingFields = [];
      Array.prototype.forEach.call(form.elements, function (element) {
        if (element.tagName !== 'INPUT' || !element.name) return;
        if (element.value === '') {
          if (element.required) missingFields.push(element.name);
          values[element.name] = null;
          return;
        }
        values[element.name] = Number(element.value);
      });
      var result = form.querySelector('[data-decision-result]');
      result.replaceChildren();
      if (missingFields.length) {
        appendDecisionLine(result, 'strong', '입력하지 않은 항목이 있습니다.');
        appendDecisionLine(result, 'p', '모든 값을 입력한 뒤 다시 확인해 주세요.');
        revealResult(result);
        return;
      }

      config.programs.forEach(function (program) {
        var section = document.createElement('section');
        section.className = 'decision-program';
        appendDecisionLine(section, 'h3', program.name);
        var computable = program.tiers.filter(function (tier) { return !tier.uncomputable; });
        if (!computable.length) {
          appendDecisionLine(section, 'strong', '공개된 정량 조건이 없습니다.');
          if (program.note) appendDecisionLine(section, 'small', program.note);
          result.appendChild(section);
          return;
        }
        var matchedIndex = -1;
        var matchedPath = null;
        for (var index = 0; index < computable.length; index += 1) {
          var candidatePath = matchingPath(computable[index], values);
          if (candidatePath) {
            matchedIndex = index;
            matchedPath = candidatePath;
            break;
          }
        }
        if (matchedIndex >= 0) {
          var matched = computable[matchedIndex];
          var matchedName = decisionTierName(matched.label);
          if (matchedPath.result_status === 'needs_confirmation') {
            appendDecisionLine(section, 'strong', '입력값이 ' + matchedName + ' 공개 숫자 조합에 해당합니다.');
            appendDecisionLine(section, 'p', matchedPath.result_note);
          } else {
            appendDecisionLine(section, 'strong', '입력값 기준 ' + matchedName + ' 조건을 충족합니다.');
            var higher = matchedIndex > 0 ? computable[matchedIndex - 1] : null;
            if (higher) {
              appendDecisionLine(section, 'p', higher.label + '까지 더 필요한 조건: ' + bestGapText(higher, values));
            } else {
              var ranked = program.tiers.find(function (tier) { return tier.uncomputable; });
              if (ranked) appendDecisionLine(section, 'p', ranked.label + ': ' + ranked.uncomputable);
            }
          }
        } else {
          var entry = computable[computable.length - 1];
          appendDecisionLine(section, 'strong', '아직 ' + decisionTierName(entry.label) + ' 조건에 도달하지 못했습니다.');
          appendDecisionLine(section, 'p', '더 필요한 조건: ' + bestGapText(entry, values));
        }
        if (program.note) appendDecisionLine(section, 'small', program.note);
        result.appendChild(section);
      });
      appendDecisionLine(result, 'small', '이 결과는 입력값을 등록된 공식 기준에 대입한 참고값이며 최종 선정 결과가 아닙니다.');
      revealResult(result);
    });
  });

  var totalCostCalculators = document.querySelectorAll('[data-total-cost-calculator]');

  totalCostCalculators.forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var result = form.querySelector('[data-total-cost-result]');
      result.replaceChildren();
      var config;
      try {
        config = JSON.parse(form.getAttribute('data-total-cost-config'));
      } catch (error) {
        showTotalCostErrors(result, ['계산기 설정을 읽을 수 없습니다.']);
        return;
      }

      var configError = totalCostConfigError(config);
      if (configError) {
        showTotalCostErrors(result, [configError]);
        return;
      }
      var inputState = readTotalCostInputs(form, config);
      if (inputState.errors.length) {
        showTotalCostErrors(result, inputState.errors);
        return;
      }

      var duration = inputState.values[config.duration_field];
      var calculated = [];
      config.scenarios.forEach(function (scenario) {
        var cycleMonths = scenario.recurring_every_months.value;
        var completedCycles = Math.floor(duration / cycleMonths);
        var remainderMonths = duration - (completedCycles * cycleMonths);
        var unitFactor = 1;
        if (scenario.per_unit) {
          unitFactor = inputState.values[scenario.per_unit.field] * scenario.per_unit.multiplier;
        }
        var recurringTotal = scenario.recurring_cost.value * completedCycles * unitFactor;
        var completedSubtotal = scenario.fixed_cost.value + recurringTotal;
        var complete = remainderMonths === 0;
        calculated.push({
          scenario: scenario,
          completedCycles: completedCycles,
          remainderMonths: remainderMonths,
          unitFactor: unitFactor,
          recurringTotal: recurringTotal,
          completedSubtotal: completedSubtotal,
          complete: complete,
          total: complete ? completedSubtotal : null,
          monthlyAverage: complete ? completedSubtotal / duration : null
        });
      });

      var invalidResult = calculated.some(function (item) {
        return !Number.isFinite(item.completedSubtotal) ||
          (item.complete && (!Number.isFinite(item.total) || !Number.isFinite(item.monthlyAverage)));
      });
      if (invalidResult) {
        showTotalCostErrors(result, ['입력값이 너무 커서 유효한 총액을 계산할 수 없습니다.']);
        return;
      }

      var comparable = calculated.filter(function (item) { return item.complete; });
      var lowestTotal = comparable.length
        ? Math.min.apply(null, comparable.map(function (item) { return item.total; }))
        : null;
      var lowestNames = comparable.filter(function (item) {
        return nearlyEqual(item.total, lowestTotal);
      }).map(function (item) {
        return item.scenario.name;
      });
      if (comparable.length) {
        appendDecisionLine(
          result,
          'strong',
          '최저 비용: ' + lowestNames.join(', ') + ' · ' + formatCost(lowestTotal, config.currency_unit)
        );
      } else {
        appendDecisionLine(result, 'strong', '완전한 결제 주기로 비교 가능한 시나리오가 없습니다.');
      }

      calculated.forEach(function (item) {
        var scenario = item.scenario;
        var section = document.createElement('section');
        section.className = 'total-cost-scenario';
        appendDecisionLine(section, 'h3', scenario.name);
        if (item.complete) {
          appendDecisionLine(section, 'strong', '총액 ' + formatCost(item.total, config.currency_unit));
          appendDecisionLine(
            section,
            'p',
            '월평균 ' + formatCost(item.monthlyAverage, config.currency_unit) + ' (' + duration + '개월 기준)'
          );
        } else {
          appendDecisionLine(section, 'strong', duration + '개월 총액은 확정 계산하지 않습니다.');
          appendDecisionLine(
            section,
            'p',
            '완전주기 소계 ' + formatCost(item.completedSubtotal, config.currency_unit) +
              ' (전체 기간 총액 아님)'
          );
        }
        var formula = '고정비 ' + formatCost(scenario.fixed_cost.value, config.currency_unit) +
          ' + 반복비 ' + formatCost(scenario.recurring_cost.value, config.currency_unit) +
          ' × 완전한 결제 주기 ' + item.completedCycles + '회';
        if (scenario.per_unit) {
          formula += ' × ' + formatNumber(inputState.values[scenario.per_unit.field]) +
            ' × 배수 ' + formatNumber(scenario.per_unit.multiplier);
        }
        appendDecisionLine(section, 'p', formula);
        if (item.complete && lowestTotal !== null) {
          var difference = item.total - lowestTotal;
          appendDecisionLine(
            section,
            'p',
            nearlyEqual(difference, 0)
              ? '최저 비용과 동일'
              : '최저 비용 대비 +' + formatCost(difference, config.currency_unit)
          );
        } else {
          appendDecisionLine(section, 'p', '최저 비용 비교에서 제외');
        }
        appendDecisionLine(
          section,
          'p',
          scenario.recurring_every_months.value + '개월 주기 중 ' + item.completedCycles + '회만 계산'
        );
        if (item.remainderMonths > 0) {
          var warning = document.createElement('p');
          warning.className = 'total-cost-warning';
          warning.textContent = '남은 ' + item.remainderMonths + '개월: 계산 제외/확인 필요';
          section.appendChild(warning);
        }
        if (scenario.note) appendDecisionLine(section, 'small', scenario.note);
        result.appendChild(section);
      });
      appendDecisionLine(
        result,
        'small',
        'whole_cycles_only 정책: 환불·부분 개월 비례 계산 없이 완전한 결제 주기만 총액에 포함했습니다.'
      );
      revealResult(result);
    });
  });

  function totalCostConfigError(config) {
    if (!config || config.calculation_policy !== 'whole_cycles_only') {
      return 'whole_cycles_only 계산 정책이 아니어서 계산을 중단했습니다.';
    }
    if (!Array.isArray(config.fields) || !config.fields.length ||
        !Array.isArray(config.scenarios) || config.scenarios.length < 2) {
      return '계산기 필드 또는 비교 시나리오 설정이 올바르지 않습니다.';
    }
    var fields = {};
    for (var fieldIndex = 0; fieldIndex < config.fields.length; fieldIndex += 1) {
      var field = config.fields[fieldIndex];
      var hasMaximum = Boolean(field) && typeof field.max !== 'undefined';
      if (!field || typeof field.name !== 'string' || fields[field.name] ||
          !Number.isFinite(field.min) || !Number.isFinite(field.step) || field.step <= 0 ||
          (hasMaximum && (!Number.isFinite(field.max) || field.max < field.min)) ||
          !Number.isFinite(field.default) || field.default < field.min ||
          (hasMaximum && field.default > field.max) ||
          typeof field.required !== 'boolean') {
        return '숫자 입력 필드 설정이 올바르지 않습니다.';
      }
      fields[field.name] = field;
    }
    var durationField = fields[config.duration_field];
    if (!durationField || durationField.unit !== '개월' || durationField.required !== true) {
      return '기간 필드는 필수 개월 입력이어야 합니다.';
    }
    if (typeof config.currency_unit !== 'string' || !config.currency_unit) {
      return '비용 단위 설정이 없습니다.';
    }
    for (var scenarioIndex = 0; scenarioIndex < config.scenarios.length; scenarioIndex += 1) {
      var scenario = config.scenarios[scenarioIndex];
      if (!scenario || typeof scenario.name !== 'string' || !scenario.name) {
        return '시나리오 이름 설정이 올바르지 않습니다.';
      }
      if (!validCostValue(scenario.fixed_cost, true) ||
          !validCostValue(scenario.recurring_cost, true) ||
          !validCostValue(scenario.recurring_every_months, false)) {
        return scenario.name + ' 시나리오의 비용 또는 결제 주기 설정이 올바르지 않습니다.';
      }
      if (scenario.fixed_cost.unit !== config.currency_unit ||
          scenario.recurring_cost.unit !== config.currency_unit ||
          scenario.recurring_every_months.unit !== '개월' ||
          !Number.isInteger(scenario.recurring_every_months.value)) {
        return scenario.name + ' 시나리오의 단위 설정이 올바르지 않습니다.';
      }
      if (scenario.per_unit) {
        if (!fields[scenario.per_unit.field] || scenario.per_unit.field === config.duration_field ||
            fields[scenario.per_unit.field].required !== true ||
            !Number.isFinite(scenario.per_unit.multiplier) || scenario.per_unit.multiplier <= 0) {
          return scenario.name + ' 시나리오의 단위 배수 설정이 올바르지 않습니다.';
        }
      }
    }
    return '';
  }

  function validCostValue(value, allowZero) {
    return value && Number.isFinite(value.value) && typeof value.unit === 'string' && value.unit &&
      (allowZero ? value.value >= 0 : value.value > 0);
  }

  function readTotalCostInputs(form, config) {
    var values = {};
    var errors = [];
    config.fields.forEach(function (field) {
      var input = form.elements[field.name];
      var rawValue = input ? input.value.trim() : '';
      if (!rawValue) {
        values[field.name] = null;
        if (field.required) errors.push(field.label + ': 필수값을 입력해 주세요.');
        return;
      }
      var value = Number(rawValue);
      if (!Number.isFinite(value)) {
        errors.push(field.label + ': 유효한 숫자를 입력해 주세요.');
        return;
      }
      if (value < field.min) {
        errors.push(field.label + ': ' + field.min + field.unit + ' 이상을 입력해 주세요.');
        return;
      }
      if (Number.isFinite(field.max) && value > field.max) {
        errors.push(field.label + ': 최대 ' + field.max + field.unit + '까지 입력해 주세요.');
        return;
      }
      if (!stepAligned(value, field.min, field.step)) {
        errors.push(field.label + ': ' + field.step + field.unit + ' 단위로 입력해 주세요.');
        return;
      }
      values[field.name] = value;
    });
    var duration = values[config.duration_field];
    if (duration !== null && typeof duration !== 'undefined' &&
        (!Number.isFinite(duration) || duration <= 0 || !Number.isInteger(duration))) {
      errors.push('이용 기간: 0보다 큰 정수 개월을 입력해 주세요.');
    }
    return {values: values, errors: errors};
  }

  function stepAligned(value, minimum, step) {
    var quotient = (value - minimum) / step;
    return Math.abs(quotient - Math.round(quotient)) <= 1e-9 * Math.max(1, Math.abs(quotient));
  }

  function nearlyEqual(left, right) {
    return Math.abs(left - right) <= 1e-9 * Math.max(1, Math.abs(left), Math.abs(right));
  }

  function showTotalCostErrors(result, errors) {
    result.replaceChildren();
    appendDecisionLine(result, 'strong', '총비용을 계산할 수 없습니다.');
    errors.forEach(function (error) {
      appendDecisionLine(result, 'p', error);
    });
    revealResult(result);
  }

  function formatCost(value, unit) {
    return formatNumber(value) + unit;
  }

  function formatNumber(value) {
    return new Intl.NumberFormat('ko-KR', {maximumFractionDigits: 2}).format(value);
  }

  function matchingPath(tier, values) {
    return tier.paths.find(function (path) {
      return path.conditions.every(function (condition) {
        return conditionMatches(condition, values[condition.field]);
      });
    });
  }

  function conditionMatches(condition, value) {
    if (value === null || typeof value === 'undefined') return false;
    if (condition.operator === 'gte') return value >= condition.value;
    if (condition.operator === 'lte') return value <= condition.value;
    return value === condition.value;
  }

  function bestGapText(tier, values) {
    var candidates = tier.paths.map(function (path) {
      var gaps = path.conditions.filter(function (condition) {
        return !conditionMatches(condition, values[condition.field]);
      }).map(function (condition) {
        var current = values[condition.field];
        if (current === null || typeof current === 'undefined') {
          return condition.label + ' 입력 필요';
        }
        if (condition.operator === 'gte') {
          return condition.label + ' ' + formatAmount(condition.value - current) + (condition.unit || '') + ' 추가';
        }
        if (condition.operator === 'lte') {
          return condition.label + ' ' + formatAmount(condition.value) + (condition.unit || '') + ' 이하 필요';
        }
        return condition.label + ' ' + formatAmount(condition.value) + (condition.unit || '') + ' 필요';
      });
      return gaps.length ? gaps.join(' · ') : '추가 조건 없음';
    });
    candidates.sort(function (left, right) { return left.length - right.length; });
    return candidates[0];
  }

  function appendDecisionLine(parent, tagName, value) {
    var element = document.createElement(tagName);
    element.textContent = value;
    parent.appendChild(element);
  }

  function formatAmount(value) {
    return new Intl.NumberFormat('ko-KR', {maximumFractionDigits: 1}).format(Math.max(0, value));
  }
})();
