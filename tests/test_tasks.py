import os
import time
import uuid
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC

BASE = os.getenv("APP_URL", "http://localhost:5173")

@pytest.fixture
def browser():
    options = webdriver.ChromeOptions()
    options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    remote_url = os.getenv("REMOTE_WEBDRIVER")
    if remote_url:
        driver = webdriver.Remote(
            command_executor=remote_url,
            options=options
        )
    else:
        driver = webdriver.Chrome(options=options)

    driver.implicitly_wait(2)
    driver.get(BASE)
    yield driver
    driver.quit()

def add_task(driver, title, description=""):
    driver.find_element(By.CSS_SELECTOR, '[data-testid="task-title"]').send_keys(title)
    driver.find_element(By.CSS_SELECTOR, '[data-testid="task-description"]').send_keys(description)
    driver.find_element(By.CSS_SELECTOR, '[data-testid="add-task"]').click()
    WebDriverWait(driver, 10).until(
        EC.presence_of_element_located((By.XPATH, f"//*[contains(text(),'{title}')]"))
    )

def task_exists(driver, title):
    return title in driver.find_element(By.TAG_NAME, "body").text

def test_01_page_loads(browser):
    assert "TaskFlow" in browser.title or "TaskFlow" in browser.page_source

def test_02_heading_visible(browser):
    assert "Good work starts here." in browser.page_source

def test_03_create_task(browser):
    add_task(browser, "SeleniumCreate01")
    assert task_exists(browser, "SeleniumCreate01")

def test_04_create_task_with_description(browser):
    add_task(browser, "DescriptionTask02", "Test description 02")
    assert "Test description 02" in browser.page_source

def test_05_task_survives_reload(browser):
    add_task(browser, "PersistTask03")
    browser.refresh()
    assert task_exists(browser, "PersistTask03")

def test_06_search_task(browser):
    add_task(browser, "FindMeTask04")
    search = browser.find_element(By.CSS_SELECTOR, '[data-testid="task-search"]')
    search.send_keys("FindMeTask04")
    assert task_exists(browser, "FindMeTask04")

def test_07_search_no_results(browser):
    browser.find_element(By.CSS_SELECTOR, '[data-testid="task-search"]').send_keys("NoSuchTaskXYZ")
    assert "No tasks found" in browser.page_source

def test_08_pending_filter(browser):
    add_task(browser, "PendingTask05")
    Select(browser.find_element(By.CSS_SELECTOR, '[data-testid="task-filter"]')).select_by_value("pending")
    assert task_exists(browser, "PendingTask05")

def test_09_completed_filter(browser):
    title = f"CompletedFilterTest09_{uuid.uuid4().hex[:8]}"
    add_task(browser, title)

    cards = browser.find_elements(By.CSS_SELECTOR, '[data-testid="task-item"]')
    card = next(c for c in cards if title in c.text)
    card.find_element(By.CSS_SELECTOR, '[data-testid="toggle-task"]').click()

    WebDriverWait(browser, 10).until(
        lambda d: "Completed" in next(
            c for c in d.find_elements(By.CSS_SELECTOR, '[data-testid="task-item"]')
            if title in c.text
        ).text
    )

    Select(browser.find_element(By.CSS_SELECTOR, '[data-testid="task-filter"]')).select_by_value("completed")
    WebDriverWait(browser, 10).until(lambda d: title in d.find_element(By.TAG_NAME, "body").text)
    assert task_exists(browser, title)

def test_10_mark_completed(browser):
    add_task(browser, "MarkDoneTask07")
    browser.find_element(By.CSS_SELECTOR, '[data-testid="toggle-task"]').click()
    WebDriverWait(browser, 10).until(lambda d: "Completed" in d.page_source)
    assert "Completed" in browser.page_source

def test_11_toggle_back_pending(browser):
    add_task(browser, "ToggleBackTask08")
    toggle = browser.find_element(By.CSS_SELECTOR, '[data-testid="toggle-task"]')
    toggle.click()
    time.sleep(.3)
    browser.find_element(By.CSS_SELECTOR, '[data-testid="toggle-task"]').click()
    assert "Pending" in browser.page_source

def test_12_edit_task_title(browser):
    add_task(browser, "OldTitleTask09")
    browser.find_element(By.CSS_SELECTOR, '[data-testid="edit-task"]').click()
    field = browser.find_element(By.XPATH, "//input[@aria-label='Edit title']")
    field.clear()
    field.send_keys("NewTitleTask09")
    browser.find_element(By.CSS_SELECTOR, '[data-testid="save-edit"]').click()
    WebDriverWait(browser, 10).until(lambda d: "NewTitleTask09" in d.page_source)
    assert task_exists(browser, "NewTitleTask09")

def test_13_edit_task_description(browser):
    add_task(browser, "EditDescriptionTask10", "Old description")
    browser.find_element(By.CSS_SELECTOR, '[data-testid="edit-task"]').click()
    field = browser.find_element(By.XPATH, "//textarea[@aria-label='Edit description']")
    field.clear()
    field.send_keys("Updated description")
    browser.find_element(By.CSS_SELECTOR, '[data-testid="save-edit"]').click()
    def description_is_saved(driver):
        cards = driver.find_elements(By.CSS_SELECTOR, '[data-testid="task-item"]')
        return any(
            "EditDescriptionTask10" in card.text
            and "Updated description" in card.text
            for card in cards
        )

    WebDriverWait(browser, 15).until(description_is_saved)

    card = next(
        c for c in browser.find_elements(By.CSS_SELECTOR, '[data-testid="task-item"]')
        if "EditDescriptionTask10" in c.text
    )
    assert "Updated description" in card.text

def test_14_delete_task(browser):
    add_task(browser, "DeleteTask11")
    cards = browser.find_elements(By.CSS_SELECTOR, '[data-testid="task-item"]')
    card = next(c for c in cards if "DeleteTask11" in c.text)
    card.find_element(By.CSS_SELECTOR, '[data-testid="delete-task"]').click()
    browser.switch_to.alert.accept()
    WebDriverWait(browser, 10).until(
        lambda d: "DeleteTask11" not in d.find_element(By.TAG_NAME, "body").text
    )
    assert not task_exists(browser, "DeleteTask11")

def test_15_cancel_delete(browser):
    add_task(browser, "KeepTask12")
    browser.find_element(By.CSS_SELECTOR, '[data-testid="delete-task"]').click()
    browser.switch_to.alert.dismiss()
    assert task_exists(browser, "KeepTask12")

def test_16_empty_state(browser):
    browser.find_element(By.CSS_SELECTOR, '[data-testid="task-search"]').send_keys("AbsolutelyNoMatch987")
    assert "No tasks found" in browser.page_source
